/**
 * npm run deploy. Puts the website and its server online, on Expo's hosting, and then sends the same
 * version to the Android apps.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseEnv } from 'node:util';

import { getConfig } from 'expo/config';

const ROOT = resolve(__dirname, '..');

/** Everything the server needs. Other settings, like the Android key password, stay here. */
const NAMES = [
  'DATABASE_URL',
  'GROQ_API_KEYS',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'BREVO_API_KEY',
  'BREVO_SENDER',
  'TRAVELPAYOUTS_TOKEN',
];

function run(args: string[], options: { input?: string; env?: Record<string, string> } = {}) {
  const { status, error } = spawnSync('npx', args, {
    cwd: ROOT,
    env: { ...process.env, ...options.env },
    input: options.input,
    stdio: [options.input === undefined ? 'inherit' : 'pipe', 'inherit', 'inherit'],
  });
  if (error) throw error;
  if (status !== 0) throw new Error(`${args.slice(0, 2).join(' ')} stopped. The reason is above.`);
}

const origin: unknown = getConfig(ROOT).exp.extra?.router?.origin;
if (typeof origin !== 'string') throw new Error('Add the address to app.json. See README.md.');

const settings = parseEnv(readFileSync(join(ROOT, '.env.local'), 'utf8'));
if (!settings.DATABASE_URL) throw new Error('Add DATABASE_URL to .env.local. See README.md.');

const sent = Object.entries({ ...settings, APP_ORIGIN: origin }).filter(
  ([name, value]) => value && [...NAMES, 'APP_ORIGIN'].includes(name),
);
const EAS = ['--yes', 'eas-cli@latest'];
// Through a pipe, so the keys are never in a second file or in the list of running programs.
run([...EAS, 'env:push', 'production', '--path', '/dev/stdin', '--force'], {
  input: sent.map(([name, value]) => `${name}="${value}"\n`).join(''),
});

run(['expo', 'export', '--platform', 'web']);

// Without this, Expo would also send everything else in .env.local.
const env = { EXPO_NO_DOTENV: '1' };
const flags = process.argv.slice(2);
run([...EAS, 'deploy', '--prod', '--environment', 'production', '--non-interactive', ...flags], {
  env,
});

// After the server, because the new app can need something new from it.
const { status } = spawnSync('npx', ['tsx', 'scripts/update.ts'], { cwd: ROOT, stdio: 'inherit' });
if (status !== 0) console.log('\nThe website is online. The Android apps stay as they are.');
