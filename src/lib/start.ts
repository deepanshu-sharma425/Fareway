import { useEffect, useState, useSyncExternalStore } from 'react';

import { load, save } from '@/session/storage';

import { STARTS } from './trip';

const KEY = 'fareway.start';

/** The city that the person picked. null until then, because the app can't know where they are. */
let start: string | null = null;
const listeners = new Set<() => void>();

function change(next: string) {
  start = next;
  for (const listener of listeners) listener();
}

export function setStart(next: string) {
  change(next);
  save(KEY, next).catch(() => {
    // Without storage the app asks again next time.
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The starting city from this visit or the last one. */
export const useStart = (): string | null =>
  useSyncExternalStore(
    subscribe,
    () => start,
    () => null,
  );

/**
 * Reads the city from the last visit. Screens wait for it: home looks different with a city, and it
 * must not change its shape while it opens.
 */
export function useSavedStart(): { isLoading: boolean } {
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    load(KEY)
      .catch(() => null)
      .then((saved) => {
        const known = STARTS.find(({ id }) => id === saved);
        if (known && start === null) change(known.id);
        setIsLoading(false);
      });
  }, []);
  return { isLoading };
}
