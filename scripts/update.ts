/** npm run update. Sends the app in this folder to every phone that has it. No new APK needed. */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

import { getConfig } from 'expo/config';

import { APP_CODE, exportAppCode, nativeChanges, readAppFile, saveAppFile } from './appCode';

const ROOT = resolve(__dirname, '..');
const NEW_FILE =
  'Raise "version" and "versionCode" in app.json, run npm run apk, and put the file on GitHub. ' +
  'The app shows people that there is a new version.';

async function main() {
  const { exp } = getConfig(ROOT, { isPublicConfig: true });
  const { version = '', updates } = exp;
  const channel = updates?.requestHeaders?.['expo-channel-name'];
  if (!channel) throw new Error('app.json has no "expo-channel-name", so no app can get updates.');

  const file = readAppFile(version);
  if (!file) throw new Error(`There is no Android app ${version} in apk/ yet. ${NEW_FILE}`);
  const changes = await nativeChanges(file);
  if (changes.length > 0)
    throw new Error(
      `This change needs a new Android app, because of: ${changes.join(', ')}. ${NEW_FILE}`,
    );

  const code = exportAppCode();
  if (code === file.code) {
    console.log('\nThe app did not change, so there is nothing to send.');
    return;
  }

  const git = spawnSync('git', ['log', '-1', '--format=%s'], { cwd: ROOT, encoding: 'utf8' });
  const { status } = spawnSync(
    'npx',
    [
      ...['--yes', 'eas-cli@latest', 'update', '--channel', channel, '--platform', 'android'],
      ...['--skip-bundler', '--input-dir', APP_CODE, '--environment', 'production'],
      ...['--message', git.stdout?.trim() || `Fareway ${version}`, '--non-interactive'],
    ],
    { cwd: ROOT, env: { ...process.env, EXPO_NO_DOTENV: '1' }, stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('The update was not sent. The reason is above.');
  saveAppFile(version, { ...file, code });
  console.log(`\nSent. Everyone with Fareway ${version} sees it the next time they open the app.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
