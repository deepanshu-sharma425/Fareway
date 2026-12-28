import { useEffect, useState, useSyncExternalStore } from 'react';

import { load, save } from '@/session/storage';

import { setTexts } from './index';
import type { Language } from './index';

const KEY = 'fareway.language';

export const LANGUAGES: readonly { value: Language; name: string; shortName: string }[] = [
  { value: 'en', name: 'English', shortName: 'EN' },
  { value: 'hi', name: 'हिन्दी', shortName: 'हिन्दी' },
];

let language: Language = 'en';
const listeners = new Set<() => void>();

/** The Hindi texts are only fetched by people who read them. */
async function change(next: Language) {
  setTexts(next, next === 'hi' ? (await import('./hi')).hi : {});
  language = next;
  // Browsers and screen readers want to know it too. Phones have no document.
  if (typeof document !== 'undefined') document.documentElement.lang = next;
  for (const listener of listeners) listener();
}

/** Screens with old texts are drawn again, because the root layout uses the language as a key. */
export async function setLanguage(next: Language) {
  await change(next);
  save(KEY, next).catch(() => {
    // Without storage the app starts in the language of the phone next time.
  });
}

export const useLanguage = (): Language =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => language,
    () => 'en',
  );

const ofDevice = (): Language =>
  Intl.DateTimeFormat().resolvedOptions().locale.startsWith('hi') ? 'hi' : 'en';

/** Screens wait for the language from the last visit, or the one of the phone. */
export function useSavedLanguage(): { isLoading: boolean } {
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    load(KEY)
      .catch(() => null)
      .then((saved) => change(saved === 'hi' || saved === 'en' ? saved : ofDevice()))
      .catch(() => {
        // The Hindi texts did not arrive, so the app stays in English.
      })
      .finally(() => setIsLoading(false));
  }, []);
  return { isLoading };
}
