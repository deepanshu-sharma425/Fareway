import { createHash } from 'node:crypto';

import type { GoogleProblem } from '@/lib/account';

import type { Accounts, GoogleProfile, Session } from './accounts';
import { hashToken, newToken } from './db';
import type { Db } from './db';

/**
 * Sign in with Google for the website and the phone apps, with one Google client.
 *
 * 1. begin     The app gets a Google address to open, and a secret that it keeps.
 * 2. callback  Google sends the browser back here. We ask Google who it is, and send the browser
 *              to the app with a code that works once.
 * 3. finish    The app gives the code and its secret, and gets a session.
 *
 * Someone who sees the code on its way to the app can't use it without the secret.
 */

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

const MINUTE_MS = 60 * 1000;
/** Time to pick a Google account. */
const VISIT_MS = 10 * MINUTE_MS;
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
    /^raasta:\/\/\/?google$/.test(returnTo) ||
    (isDevelopment && /^exps?:\/\/[\w.:-]+\/--\/google$/.test(returnTo))
  );
}

function withParams(address: string, params: Record<string, string>): string {
  return `${address}?${new URLSearchParams(params).toString()}`;
}

interface Visit {
  state: string;
  nonce: string;
  verifier: string;
  return_to: string;
}

interface Options {
  db: Db;
  accounts: Accounts;
  clientId: string;
  clientSecret: string;
  fetchFn?: typeof fetch;
  now?: () => number;
}

export function createGoogleSignIn(options: Options) {
  const { db, accounts, clientId, clientSecret, fetchFn = fetch, now = Date.now } = options;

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
    begin(origin: string, returnTo: string): { url: string; secret: string } {
      const [state, secret, nonce, verifier] = [newToken(), newToken(), newToken(), newToken()];
      db.prepare('DELETE FROM google_visits WHERE expires_at < ?').run(now());
      db.prepare(
        `INSERT INTO google_visits (state, secret_hash, nonce, verifier, return_to, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(state, hashToken(secret), nonce, verifier, returnTo, now() + VISIT_MS);

      const url = withParams(AUTH_URL, {
        response_type: 'code',
        client_id: clientId,
        redirect_uri: origin + CALLBACK_PATH,
        scope: 'openid email profile',
        state,
        nonce,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
        prompt: 'select_account',
      });
      return { url, secret };
    },

    /** Returns the address to send the browser to. */
    async callback(origin: string, params: URLSearchParams): Promise<string> {
      const visit = db
        .prepare(
          `SELECT state, nonce, verifier, return_to FROM google_visits
           WHERE state = ? AND user_id IS NULL AND expires_at > ?`,
        )
        .get(params.get('state') ?? '', now()) as unknown as Visit | undefined;
      if (!visit) return withParams(`${origin}/google`, { error: 'failed' });

      const stop = (error: GoogleProblem) => {
        db.prepare('DELETE FROM google_visits WHERE state = ?').run(visit.state);
        return withParams(visit.return_to, { error });
      };
      const googleCode = params.get('code');
      if (!googleCode)
        return stop(params.get('error') === 'access_denied' ? 'cancelled' : 'failed');

      const profile = await getProfile(googleCode, visit, origin).catch((error: unknown) => {
        console.warn('Google sign-in: no reply', error instanceof Error ? error.name : '');
        return null;
      });
      if (!profile) return stop('failed');
      const userId = accounts.findOrAddGoogleUser(profile);
      if (!userId) return stop('password');

      const code = newToken();
      db.prepare(
        'UPDATE google_visits SET user_id = ?, code_hash = ?, expires_at = ? WHERE state = ?',
      ).run(userId, hashToken(code), now() + CODE_MS, visit.state);
      return withParams(visit.return_to, { code });
    },

    /** null when the code is wrong, used or too old, or the secret belongs to another visit. */
    finish(code: string, secret: string): Session | null {
      const visit = db
        .prepare(
          `DELETE FROM google_visits WHERE code_hash = ? AND expires_at > ?
           RETURNING user_id, secret_hash`,
        )
        .get(hashToken(code), now()) as { user_id: string; secret_hash: string } | undefined;
      if (!visit || visit.secret_hash !== hashToken(secret)) return null;
      return accounts.startSession(visit.user_id);
    },
  };
}
