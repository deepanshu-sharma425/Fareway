/**
 * npm run google. Switches on "Continue with Google".
 *
 * Only the owner of a Google account can make the client that Google asks for. This opens the right
 * page, waits for the file that Google gives you, checks it, saves it and puts the app online again.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseEnv } from 'node:util';

import { getConfig } from 'expo/config';

import { CALLBACK_PATH } from '../src/server/google';

const ROOT = resolve(__dirname, '..');
const SETTINGS = join(ROOT, '.env.local');
const DOWNLOADS = join(homedir(), 'Downloads');
const CONSOLE = 'https://console.cloud.google.com/auth/clients';
const WAIT_MINUTES = 30;

const origin: unknown = getConfig(ROOT).exp.extra?.router?.origin;
if (typeof origin !== 'string') throw new Error('Add the address to app.json. See README.md.');
/** Google sends people back only to these addresses: the website, and the app on this computer. */
const CALLBACKS = [origin, 'http://localhost:8081'].map((address) => address + CALLBACK_PATH);

const STEPS = `
Google opens now. Do this once, with the Google account that should own the app:

 1. Pick or create a project. If Google asks for it, press "Get started":
      App name       Fareway
      Audience       External
 2. Create client:
      Type           Web application
      Name           Fareway
      Authorized redirect URIs, both of them:
${CALLBACKS.map((address) => `                     ${address}`).join('\n')}
 3. Press "Download JSON" and keep the file in Downloads.
 4. Under "Branding", fill in these two, and save:
      Home page      ${origin}/about
      Privacy policy ${origin}/privacy
 5. Under "Audience", press "Publish app". Until then only you can sign in.

This window waits for the file and does the rest.
`;

interface Client {
  client_id: string;
  client_secret: string;
  redirect_uris?: string[];
}

/** The newest file from Google in Downloads, or null. */
function findFile(): string | null {
  const files = readdirSync(DOWNLOADS)
    .filter((name) => /^client_secret.*\.json$/.test(name))
    .map((name) => join(DOWNLOADS, name))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  return files[0] ?? null;
}

function readClient(file: string): Client {
  const { web } = JSON.parse(readFileSync(file, 'utf8')) as { web?: Client };
  if (!web)
    throw new Error('This client is not for the web. Create one of the type Web application');
  if (!web.client_id || !web.client_secret)
    throw new Error('The file has no secret. Download it again');
  const missing = CALLBACKS.filter((address) => !web.redirect_uris?.includes(address));
  if (missing.length > 0) {
    throw new Error(
      `Add this under "Authorized redirect URIs", save, and download the file again:\n${missing.join('\n')}`,
    );
  }
  return web;
}

/** A made-up code. Google complains about the code when the client is right, and else about it. */
async function checkWithGoogle({ client_id, client_secret }: Client) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id,
      client_secret,
      code: 'made-up-code',
      grant_type: 'authorization_code',
      redirect_uri: CALLBACKS[0],
    }),
  });
  const { error } = (await response.json()) as { error?: string };
  if (error !== 'invalid_grant') throw new Error(`Google does not accept this client: ${error}`);
}

function saveSettings({ client_id, client_secret }: Client) {
  const values = { GOOGLE_CLIENT_ID: client_id, GOOGLE_CLIENT_SECRET: client_secret };
  const others = readFileSync(SETTINGS, 'utf8')
    .split('\n')
    .filter((line) => !/^\s*(export\s+)?GOOGLE_CLIENT_(ID|SECRET)\s*=/.test(line));
  const text = `${others.join('\n').trimEnd()}\n${Object.entries(values)
    .map(([name, value]) => `${name}=${value}\n`)
    .join('')}`;
  const [before, after] = [parseEnv(readFileSync(SETTINGS, 'utf8')), parseEnv(text)];
  const lost = Object.keys(before).filter((name) => !(name in after));
  if (lost.length > 0) throw new Error(`.env.local would lose ${lost.join(', ')}`);
  writeFileSync(SETTINGS, text, { mode: 0o600 });
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function main() {
  let file = process.argv[2] ? resolve(process.argv[2]) : findFile();
  if (!file) {
    console.log(STEPS);
    spawnSync('open', [CONSOLE]);
    const end = Date.now() + WAIT_MINUTES * 60_000;
    while (!file && Date.now() < end) {
      await wait(2000);
      file = findFile();
    }
    if (!file) throw new Error('No file came. Run npm run google again when you have it.');
    await wait(1000); // The browser may still be writing it.
  }

  const client = readClient(file);
  await checkWithGoogle(client);
  saveSettings(client);
  console.log('Google accepts the client, and it is saved in .env.local. Putting the app online.');

  const { status } = spawnSync('npm', ['run', 'deploy'], { cwd: ROOT, stdio: 'inherit' });
  if (status !== 0) throw new Error('The app is not online yet. Run npm run deploy again.');
  const reply = (await (await fetch(`${origin}/api/auth/google`)).json()) as { ready?: boolean };
  if (!reply.ready)
    throw new Error('The website does not know the client yet. Try npm run deploy.');
  console.log(`Done. "Continue with Google" works on ${origin} and in the Android app.`);
  console.log(`You can delete ${file} now. It holds a secret.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
