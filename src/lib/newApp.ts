import { load, save } from '@/session/storage';

/** GitHub keeps the files of the Android app. */
const NEWEST = 'https://api.github.com/repos/deepanshu-sharma425/Fareway/releases/latest';
const GIVE_UP_MS = 20_000;

const KEY = 'fareway.askAgain';
const DAY_MS = 24 * 60 * 60_000;

export interface NewApp {
  version: string;
  /** The address of the file itself, so one tap starts the download. */
  file: string;
}

/** 2.10.0 is newer than 2.9.1. */
export function isNewer(version: string, than: string): boolean {
  const old = than.split('.').map(Number);
  const parts = version.split('.').map(Number);
  const first = parts.findIndex((part, index) => part !== (old[index] ?? 0));
  return first !== -1 && parts[first] > (old[first] ?? 0);
}

/** Reads the answer of GitHub. null when it has nothing newer than this app. */
export function newAppIn(answer: unknown, current: string): NewApp | null {
  const { tag_name: tag, assets } = (answer ?? {}) as {
    tag_name?: string;
    assets?: { name: string; browser_download_url: string }[];
  };
  const version = tag?.match(/^v?(\d+(?:\.\d+)*)$/)?.[1];
  const file = assets?.find(({ name }) => name.endsWith('.apk'))?.browser_download_url;
  if (!version || !file?.startsWith('https://github.com/')) return null;
  return isNewer(version, current) ? { version, file } : null;
}

/** Leaves the person alone for a day. */
export const askTomorrow = (now = Date.now()) => save(KEY, String(now + DAY_MS));

/**
 * Some changes need a new file from GitHub, because an update can only replace the part of the app
 * that is written in TypeScript.
 */
export async function findNewApp(
  current: string,
  now = Date.now(),
  manual = false,
): Promise<NewApp | null> {
  if (!manual && now < Number(await load(KEY))) return null;
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GIVE_UP_MS);
  try {
    const response = await fetch(NEWEST, { signal: giveUp.signal });
    if (manual && !response.ok) throw new Error('Release check failed');
    return response.ok ? newAppIn(await response.json(), current) : null;
  } finally {
    clearTimeout(timer);
  }
}
