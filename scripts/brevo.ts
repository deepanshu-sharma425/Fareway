/** npm run brevo. Asks for the key of Brevo, checks it, saves it and puts the app online. */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { parseEnv } from 'node:util';

const ROOT = resolve(__dirname, '..');
const SETTINGS = join(ROOT, '.env.local');

const STEPS = `
Fareway sends the codes for forgotten passwords with Brevo. You need a free account there.

1. Sign up on https://www.brevo.com and confirm your email address.
2. Add the address that the emails come from: https://app.brevo.com/senders
   Your sign-up address is there already.
3. Make a key: https://app.brevo.com/settings/keys/api
4. Under Security > Authorized IPs, switch off "Block unknown IP addresses". The server of the app
   has a new address every time.
`;

/** The key does not show in the terminal, and it is not in the history of your commands. */
function askForKey(): Promise<string> {
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const lines = createInterface({ input: process.stdin, output: silent, terminal: true });
  process.stdout.write('Paste the key here and press Enter. It stays invisible: ');
  return new Promise((done) =>
    lines.question('', (key) => {
      lines.close();
      process.stdout.write('\n');
      done(key.trim());
    }),
  );
}

interface Sender {
  email: string;
  active: boolean;
}

async function findSenders(key: string): Promise<Sender[]> {
  const response = await fetch('https://api.brevo.com/v3/senders', { headers: { 'api-key': key } });
  const answer = (await response.json()) as { senders?: Sender[]; message?: string };
  if (!response.ok) throw new Error(`Brevo does not accept this key: ${answer.message}`);
  return (answer.senders ?? []).filter(({ active }) => active);
}

function saveSettings(values: Record<string, string>) {
  const old = readFileSync(SETTINGS, 'utf8');
  const others = old
    .split('\n')
    .filter((line) => !/^\s*(export\s+)?BREVO_(API_KEY|SENDER)\s*=/.test(line));
  const added = Object.entries(values).map(([name, value]) => `${name}=${value}\n`);
  const text = `${others.join('\n').trimEnd()}\n${added.join('')}`;
  const [before, after] = [parseEnv(old), parseEnv(text)];
  const lost = Object.keys(before).filter((name) => !(name in after));
  if (lost.length > 0) throw new Error(`.env.local would lose ${lost.join(', ')}`);
  writeFileSync(SETTINGS, text, { mode: 0o600 });
}

async function main() {
  const known = parseEnv(readFileSync(SETTINGS, 'utf8'));
  let key = known.BREVO_API_KEY;
  if (!key) {
    console.log(STEPS);
    key = await askForKey();
  }
  if (!key) throw new Error('No key. Run npm run brevo again when you have it.');

  const senders = await findSenders(key);
  const wanted = process.argv[2] ?? known.BREVO_SENDER;
  const sender = wanted ? senders.find(({ email }) => email === wanted) : senders[0];
  if (!sender) {
    throw new Error(
      wanted
        ? `Brevo has not checked ${wanted} yet. Do it on https://app.brevo.com/senders`
        : 'Brevo has no checked address yet. Add one on https://app.brevo.com/senders',
    );
  }
  saveSettings({ BREVO_API_KEY: key, BREVO_SENDER: sender.email });
  console.log(
    `Brevo accepts the key. The emails come from ${sender.email}. Putting the app online.`,
  );

  const { status } = spawnSync('npm', ['run', 'deploy'], { cwd: ROOT, stdio: 'inherit' });
  if (status !== 0) throw new Error('The app is not online yet. Run npm run deploy again.');
  console.log('Done. "Forgot password?" is on the sign-in page now. Try it with your own address.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
