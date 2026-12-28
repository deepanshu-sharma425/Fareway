/** npm run apk. Builds the Android app on this computer and puts it in apk/. */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  appendFileSync,
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
} from 'node:fs';
import { constants, homedir, setPriority, totalmem } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { parseEnv } from 'node:util';

import { getConfig } from 'expo/config';

import { exportAppCode, nativeNow, saveAppFile } from './appCode';

const ROOT = resolve(__dirname, '..');
const ANDROID = join(ROOT, 'android');
const SETTINGS = join(ROOT, '.env.local');

/** Android only installs an update when it is signed with the same key as the app before it. */
const KEY = join(ROOT, 'android-key.p12');
const PASSWORD = 'ANDROID_KEY_PASSWORD';

/** 64-bit phones, and the cheaper 32-bit phones that are common in India. */
const PROCESSORS = 'arm64-v8a,armeabi-v7a';

const STUDIO = 'Install Android Studio from https://developer.android.com/studio and open it once';

/** Returns the first folder that holds the file. */
function findFolder(file: string, folders: (string | undefined)[], help: string): string {
  const folder = folders.find((path) => path && existsSync(join(path, file)));
  if (!folder) throw new Error(help);
  return folder;
}

function run(file: string, args: string[], env: Record<string, string>, cwd = ROOT) {
  const { status, error } = spawnSync(file, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
  if (error) throw error;
  if (status !== 0) throw new Error(`${basename(file)} stopped. The reason is above.`);
}

function readKeyPassword(java: string): string {
  const settings = existsSync(SETTINGS) ? parseEnv(readFileSync(SETTINGS, 'utf8')) : {};
  const saved = settings[PASSWORD];
  if (existsSync(KEY)) {
    if (saved) return saved;
    throw new Error(`Add ${PASSWORD} to .env.local. It opens ${basename(KEY)}.`);
  }
  if (saved) {
    throw new Error(
      `${basename(KEY)} is missing. Put your copy back, or people can not update the app. ` +
        `If nobody has the app yet, remove ${PASSWORD} from .env.local to get a new key.`,
    );
  }

  const password = randomBytes(24).toString('base64url');
  run(
    join(java, 'bin/keytool'),
    [
      ...['-genkeypair', '-keystore', KEY, '-storetype', 'PKCS12', '-storepass:env', PASSWORD],
      ...['-alias', 'fareway', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000'],
      ...['-dname', 'CN=Fareway'],
    ],
    { [PASSWORD]: password },
  );
  chmodSync(KEY, 0o600);
  appendFileSync(
    SETTINGS,
    `\n# Opens ${basename(KEY)}, which signs the Android app. Keep a copy of both.\n${PASSWORD}=${password}\n`,
    { mode: 0o600 },
  );
  console.log(`Made a key for signing: ${basename(KEY)}. Keep a copy of it and of .env.local.`);
  return password;
}

async function main() {
  const { exp } = getConfig(ROOT, { isPublicConfig: true, skipSDKVersionRequirement: true });
  const java = findFolder(
    'bin/keytool',
    [process.env.JAVA_HOME, '/Applications/Android Studio.app/Contents/jbr/Contents/Home'],
    `Java is missing. ${STUDIO}, or set JAVA_HOME.`,
  );
  const sdk = findFolder(
    'build-tools',
    [
      process.env.ANDROID_HOME,
      join(homedir(), 'Library/Android/sdk'),
      join(homedir(), 'Android/Sdk'),
    ],
    `The Android tools are missing. ${STUDIO}, or set ANDROID_HOME.`,
  );
  const env = { JAVA_HOME: java, ANDROID_HOME: sdk, NODE_ENV: 'production' };
  const native = await nativeNow();
  const password = readKeyPassword(java);

  // The computer stays usable: other programs go first, and 8 GB of memory gets two workers.
  setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
  const workers = Math.max(1, Math.floor(totalmem() / 4e9));

  const expo = join(ROOT, 'node_modules/expo/bin/cli');
  run(process.execPath, [expo, 'prebuild', '-p', 'android', '--no-install', '--no-clean'], env);
  run(
    join(ANDROID, 'gradlew'),
    [
      ...['app:assembleRelease', '--no-daemon', `--max-workers=${workers}`],
      ...['--init-script', join(__dirname, 'apk.gradle')],
      `-PreactNativeArchitectures=${PROCESSORS}`,
      // Packs the C++ parts, so that the file is half the size to send around.
      '-Pexpo.useLegacyPackaging=true',
      '-Pkotlin.compiler.execution.strategy=in-process',
      '-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=1g',
    ],
    env,
    ANDROID,
  );

  // Expo's template signs with a key that everybody has, so this puts our own signature on it.
  const apk = join(ROOT, 'apk', `${exp.slug}-${exp.version}.apk`);
  mkdirSync(join(ROOT, 'apk'), { recursive: true });
  const versions = readdirSync(join(sdk, 'build-tools'));
  const newest = versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) ?? '';
  run(
    join(sdk, 'build-tools', newest, 'apksigner'),
    [
      // Without this, newer versions of Java print a warning that means nothing here.
      '-J-enable-native-access=ALL-UNNAMED',
      ...['sign', '--ks', KEY, '--ks-pass', `env:${PASSWORD}`, '--v4-signing-enabled', 'false'],
      ...['--out', apk, join(ANDROID, 'app/build/outputs/apk/release/app-release.apk')],
    ],
    { ...env, [PASSWORD]: password },
  );

  // npm run update compares with this.
  saveAppFile(exp.version ?? '', { native, code: exportAppCode() });

  console.log(`\nReady: ${relative(ROOT, apk)} (${Math.round(statSync(apk).size / 1e6)} MB)`);
  console.log('Copy it to an Android phone and open it there.');
  if (!exp.extra?.router?.origin) {
    console.log(
      'app.json has no server address yet, so this app opens without sign in, AI search and ' +
        'saved trips. README.md shows how to add it.',
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
