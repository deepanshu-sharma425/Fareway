/** What is in the Android app that people have, so that an update never needs more than that. */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { createFingerprintAsync, diffFingerprintChangesAsync, SourceSkips } from 'expo/fingerprint';
import type { Fingerprint, Options } from 'expo/fingerprint';

const ROOT = resolve(__dirname, '..');

/** The app as an update: its code and its pictures. */
export const APP_CODE = join(ROOT, '.expo/app-code');

interface AppFile {
  /** Everything that only a new file can change: packages with native code, icons and app.json. */
  native: Fingerprint;
  /** The name of the newest code that people have, from the file itself or from an update. */
  code: string;
}

const NATIVE: Options = {
  platforms: ['android'],
  silent: true,
  // Expo makes this folder from the parts that are already in the comparison.
  ignorePaths: ['android/**/*'],
  // Everything the balanced setting skips, and two files that do not end up in the app.
  sourceSkips:
    SourceSkips.ExpoConfigVersions |
    SourceSkips.ExpoConfigRuntimeVersionIfString |
    SourceSkips.EasJson |
    SourceSkips.Easignore |
    SourceSkips.AutolinkingConfigPaths |
    SourceSkips.PackageJsonScriptsAll |
    SourceSkips.GitIgnore,
};

/** Stands next to the APK. */
const noteOf = (version: string) => join(ROOT, 'apk', `fareway-${version}.json`);

export function readAppFile(version: string): AppFile | null {
  const path = noteOf(version);
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as AppFile) : null;
}

export const saveAppFile = (version: string, file: AppFile) =>
  writeFileSync(noteOf(version), JSON.stringify(file));

export const nativeNow = () => createFingerprintAsync(ROOT, NATIVE);

/** The native parts that are different from the ones in the file. */
export async function nativeChanges(file: AppFile): Promise<string[]> {
  const changes = await diffFingerprintChangesAsync(file.native, ROOT, NATIVE);
  return changes.map((change) => {
    const source =
      change.op === 'added'
        ? change.addedSource
        : change.op === 'removed'
          ? change.removedSource
          : change.afterSource;
    return source.type === 'contents' ? source.id : source.filePath;
  });
}

/** Writes the app as an update and returns its name, which only changes when the app changes. */
export function exportAppCode(): string {
  const { status } = spawnSync(
    'npx',
    ['expo', 'export', '--platform', 'android', '--output-dir', APP_CODE],
    // The keys in .env.local belong to the server.
    { cwd: ROOT, env: { ...process.env, EXPO_NO_DOTENV: '1' }, stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('The app was not built. The reason is above.');
  return readdirSync(join(APP_CODE, '_expo/static/js/android'))[0];
}
