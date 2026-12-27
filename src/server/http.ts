import type { User } from '@/lib/account';

import { createAccounts } from './accounts';
import { openDb } from './db';
import { createGoogleSignIn } from './google';
import { keep } from './keep';
import { createLimiter } from './limit';
import { createGroups } from './groups';
import { createTrips } from './trips';

const getDb = () =>
  keep('db', () => {
    const address = process.env.DATABASE_URL?.trim();
    if (!address) throw new Error('Accounts need DATABASE_URL in .env.local. See README.md.');
    return openDb(address);
  });

export const getAccounts = () => createAccounts(getDb());
export const getTrips = () => createTrips(getDb());
export const getGroups = () => createGroups(getDb());

const MINUTE_MS = 60 * 1000;
export const getSignInLimiter = () => createLimiter(getDb(), 'sign-in', 8, 15 * MINUTE_MS);
/** Per network. It is high, because in India many phones share one address. */
export const getSignUpLimiter = () => createLimiter(getDb(), 'sign-up', 30, 60 * MINUTE_MS);
/** For codes by email. The free plan sends a few hundred emails a day, to everyone together. */
export const getCodeLimiter = () => createLimiter(getDb(), 'code', 4, 30 * MINUTE_MS);
export const getCodeNetworkLimiter = () => createLimiter(getDb(), 'code-net', 20, 60 * MINUTE_MS);
/** The free AI quota is small, so one person can't use all of it. */
export const getAiLimiter = () => createLimiter(getDb(), 'ai', 20, 60 * MINUTE_MS);

/** Votes need no account, so this keeps one link from filling the database. */
export const getVoteLimiter = () => createLimiter(getDb(), 'vote', 120, 60 * MINUTE_MS);
export const getGroupLimiter = () => createLimiter(getDb(), 'group', 20, 60 * MINUTE_MS);
/** Each question about fares goes to another company. */
export const getFareLimiter = () => createLimiter(getDb(), 'fare', 60, 60 * MINUTE_MS);

/** null until both values from the Google console are in the settings. */
export function getGoogle() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return createGoogleSignIn({ db: getDb(), accounts: getAccounts(), clientId, clientSecret });
}

export const isDevelopment = () => process.env.NODE_ENV === 'development';

/** The public address of the app. Behind a proxy the request does not know it. */
export const getOrigin = (request: Request) =>
  new URL(process.env.APP_ORIGIN?.trim() || request.url).origin;

export const fail = (status: number, message: string, extra: object = {}) =>
  Response.json({ message, ...extra }, { status });

/** The body as an object with unknown values, or null when it is not a JSON object. */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const body: unknown = await request.json().catch(() => null);
  return typeof body === 'object' && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : null;
}

export const asText = (value: unknown) => (typeof value === 'string' ? value : '');

export function getToken(request: Request): string | null {
  return /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? null;
}

export async function getSignedInUser(request: Request): Promise<User | null> {
  const token = getToken(request);
  return token ? getAccounts().getUser(token) : null;
}
