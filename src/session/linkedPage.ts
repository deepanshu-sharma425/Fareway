import { useLinkingURL } from 'expo-linking';
import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { useEffect } from 'react';

import { load, save } from './storage';

const KEY = 'fareway.linked';
const KEEP_MS = 30 * 60_000;
const LINK =
  /^(?:https?:\/\/[^/]+\/|[a-z]+:\/\/\/?)((?:trip|picks|routes|route|explore|compare)\?.+)$/;

/** The page of a link to a trip or to results. Every other address gives null. */
export function linkedPage(url: string | null): string | null {
  const page = url?.match(LINK)?.[1];
  return page ? `/${page}` : null;
}

export const keepPage = (page: string, now = Date.now()) =>
  save(KEY, JSON.stringify({ page, until: now + KEEP_MS }));

/** Gives the kept page once. */
export async function takePage(now = Date.now()): Promise<string | null> {
  const text = await load(KEY);
  if (text === null) return null;
  await save(KEY, null);
  const { page, until } = JSON.parse(text) as { page: string; until: number };
  return now < until ? page : null;
}

/** Each link counts once, so signing out and in again starts on the first page. */
let lastUrl: string | null = null;

/** Without an account a link to a trip leads to the sign-in page. This opens the trip after it. */
export function useLinkedPage(isLoading: boolean, isSignedIn: boolean) {
  const url = useLinkingURL();

  useEffect(() => {
    if (isLoading) return;
    const page = url === lastUrl ? null : linkedPage(url);
    lastUrl = url;
    const next = async () => {
      if (!isSignedIn) return page && keepPage(page);
      const kept = await takePage();
      if (kept) router.push(kept as Href);
    };
    next().catch(() => {
      // Without storage the first page opens.
    });
  }, [url, isLoading, isSignedIn]);
}
