import { api } from '@/lib/api';

import { getReturnTo } from './google';

export interface GoogleVisit {
  /** The page of Google to open. */
  url: string;
  /** Stays in this app. It proves that this app started the visit. */
  secret: string;
}

/** The server forgets a visit after an hour, and picking an account takes a while too. */
const KEEP_MS = 30 * 60_000;

let next: { visit: Promise<GoogleVisit>; askedAt: number } | null = null;

/** Asks the server before the tap, so that Google opens at once. Asks again only when it must. */
export function prepareVisit(now = Date.now()): Promise<GoogleVisit> {
  if (next && now - next.askedAt < KEEP_MS) return next.visit;
  const visit = api<GoogleVisit>('/api/auth/google', { body: { returnTo: getReturnTo() } });
  next = { visit, askedAt: now };
  visit.catch(() => {
    // Without a connection a tap asks again.
    if (next?.visit === visit) next = null;
  });
  return visit;
}

/** Each visit is for one tap. */
export function takeVisit(now = Date.now()): Promise<GoogleVisit> {
  const visit = prepareVisit(now);
  next = null;
  return visit;
}
