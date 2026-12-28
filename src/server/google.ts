import { createHash } from 'node:crypto';

import type { GoogleProblem } from '@/lib/account';

import type { Accounts, GoogleProfile, Session } from './accounts';
import { hashToken, newToken } from './db';
import { createSeal } from './seal';

/**
 * Sign in with Google for the website and the phone apps, with one Google client.
 *
 * 1. begin     The app gets a Google address to open, and a secret that it keeps.
 * 2. callback  Google sends the browser back here. We ask Google who it is, and send the browser
 *              to the app with a code that works once.
 * 3. finish    The app gives the code and its secret, and gets a session.
 *
 * Someone who sees the code on its way to the app can't use it without the secret.
 *
 * Only the last step needs the database. What the server has to remember between the steps travels
 * with the browser, sealed. So Google opens at once, and one wait is left in place of six.
 */

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

const MINUTE_MS = 60 * 1000;
/** The app asks for the address before the tap, and then the person picks an account. */
const VISIT_MS = 60 * MINUTE_MS;
/** Time for the app to use the code. */
const CODE_MS = 2 * MINUTE_MS;

export const CALLBACK_PATH = '/api/auth/google/callback';

/** Google only sends people back to https addresses and to localhost. */
export function isAllowedByGoogle(origin: string): boolean {
  const { protocol, hostname } = new URL(origin);
  return protocol === 'https:' || ['localhost', '127.0.0.1'].includes(hostname);
}

/** The code may only go to our own app. Expo Go, which has any address, is for development. */
export function isOurApp(returnTo: string, origin: string, isDevelopment: boolean): boolean {
  return (
    returnTo === `${origin}/google` ||
    /^fareway:\/\/\/?google$/.test(returnTo) ||
    (isDevelopment && /^exps?:\/\/[\w.:-]+\/--\/google$/.test(returnTo))
  );
}

function withParams(address: string, params: Record<string, string>): string {
  return `${address}?${new URLSearchParams(params).toString()}`;
}

interface Visit {
  secretHash: string;
  nonce: string;
  verifier: string;
  returnTo: string;
}

interface Options {
  accounts: Accounts;
  clientId: string;
  clientSecret: string;
  fetchFn?: typeof fetch;
  now?: () => number;
}

export function createGoogleSignIn(options: Options) {
  const { accounts, clientId, clientSecret, fetchFn = fetch, now = Date.now } = options;
  const visits = createSeal<Visit>(clientSecret, 'visit', now);
  const codes = createSeal<{ profile: GoogleProfile; secretHash: string }>(
    clientSecret,
    'code',
    now,
  );

  /** Trades the code from Google for the profile. null when anything about the reply is wrong. */
  async function getProfile(
    code: string,
    { verifier, nonce }: Visit,
    origin: string,
  ): Promise<GoogleProfile | null> {
    const response = await fetchFn(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: origin + CALLBACK_PATH,
        code_verifier: verifier,
      }).toString(),
    });
    const reply = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok || typeof reply?.id_token !== 'string') {
      // Google's short error name, such as invalid_client. It holds no secrets.
      console.warn(`Google sign-in: status ${response.status}`, reply?.error ?? '');
      return null;
    }

    // The token comes straight from Google over https, so its signature needs no check.
    const claims = JSON.parse(
      Buffer.from(reply.id_token.split('.')[1] ?? '', 'base64url').toString(),
    ) as Record<string, unknown>;
    const { iss, aud, exp, sub, email, name, hd } = claims;
    const isValid =
      ISSUERS.includes(String(iss)) &&
      aud === clientId &&
      Number(exp) * 1000 > now() &&
      claims.nonce === nonce &&
      String(claims.email_verified) === 'true';
    if (!isValid || typeof sub !== 'string' || !sub || typeof email !== 'string' || !email) {
      console.warn('Google sign-in: the reply did not pass the checks');
      return null;
    }
    return {
      googleId: sub,
      email,
      name: (typeof name === 'string' && name.trim() ? name : email.split('@')[0]).slice(0, 60),
      // From Google's guide: it only speaks for Gmail and for Workspace domains.
      ownsEmail: /@gmail\.com$/i.test(email) || typeof hd === 'string',
    };
  }

  return {
    async begin(origin: string, returnTo: string): Promise<{ url: string; secret: string }> {
      const [secret, nonce, verifier] = [newToken(), newToken(), newToken()];
      const visit = { secretHash: hashToken(secret), nonce, verifier, returnTo };
      const url = withParams(AUTH_URL, {
        response_type: 'code',
        client_id: clientId,
        redirect_uri: origin + CALLBACK_PATH,
        scope: 'openid email profile',
        state: await visits.pack(visit, VISIT_MS),
        nonce,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
        prompt: 'select_account',
      });
      return { url, secret };
    },

    /** Returns the address to send the browser to. */
    async callback(origin: string, params: URLSearchParams): Promise<string> {
      const visit = await visits.open(params.get('state') ?? '');
      if (!visit) return withParams(`${origin}/google`, { error: 'failed' });
      const stop = (error: GoogleProblem) => withParams(visit.returnTo, { error });

      const googleCode = params.get('code');
      if (!googleCode)
        return stop(params.get('error') === 'access_denied' ? 'cancelled' : 'failed');

      const profile = await getProfile(googleCode, visit, origin).catch((error: unknown) => {
        console.warn('Google sign-in: no reply', error instanceof Error ? error.name : '');
        return null;
      });
      if (!profile) return stop('failed');
      const { secretHash, returnTo } = visit;
      return withParams(returnTo, { code: await codes.pack({ profile, secretHash }, CODE_MS) });
    },

    /**
     * null when the code is wrong, used or too old, or the secret belongs to another visit.
     * 'password' when the email already has an account that Google can't open.
     */
    async finish(code: string, secret: string): Promise<Session | 'password' | null> {
      const found = await codes.open(code);
      if (!found || found.secretHash !== hashToken(secret)) return null;
      return accounts.signInWithGoogle(found.profile, code);
    },
  };
}
