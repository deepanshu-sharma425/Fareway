import { createHash, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';

import { cleanEmail } from '@/lib/account';
import type { AccountForm, User } from '@/lib/account';

import { hashToken, newToken } from './db';
import type { Db } from './db';

const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_DAYS = 60;
const CODE_MS = 15 * 60 * 1000;
/** With a million codes, five guesses are not worth it. */
const CODE_TRIES = 5;

/**
 * bcrypt, in the database. It takes about 0.1 seconds, which makes guessing slow. The web server
 * can't do it, because on a free host it gets only 0.01 seconds of computing time per request.
 */
const NEW_SALT = `gen_salt('bf', 11)`;

/** bcrypt reads only 72 bytes, so it gets a short text that depends on the whole password. */
const shorten = (password: string) =>
  createHash('sha256').update(password.normalize('NFKC')).digest('base64');

/** Accounts from before 25 December 2026 have an scrypt hash until the person signs in again. */
const OLD_SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const isOldPassword = (password: string, salt: string, hash: string) =>
  new Promise<boolean>((done, fail) => {
    const key = password.normalize('NFKC');
    scrypt(key, Buffer.from(salt, 'base64'), 32, OLD_SCRYPT, (error, found) =>
      error ? fail(error) : done(timingSafeEqual(found, Buffer.from(hash, 'base64'))),
    );
  });

/**
 * Starts a session for `person`, the part of the statement before it. The database is far away, and
 * every statement takes a quarter of a second, so this is never a statement of its own.
 */
const ADD_SESSION = `
  old AS (DELETE FROM sessions WHERE expires_at < $3),
  added AS (INSERT INTO sessions (token_hash, user_id, expires_at) SELECT $1, id, $2 FROM person)`;

interface UserRow extends User {
  salt: string | null;
  hash: string | null;
  google_id: string | null;
}

export interface Session {
  token: string;
  user: User;
}

export interface GoogleProfile {
  /** Stays the same when the person changes their email address. */
  googleId: string;
  email: string;
  name: string;
  /** Google runs this mailbox, so it knows whose it is. */
  ownsEmail: boolean;
}

export type Accounts = ReturnType<typeof createAccounts>;

export function createAccounts(db: Db, now = Date.now) {
  async function findUser(email: string): Promise<UserRow | undefined> {
    const [user] = await db<UserRow>('SELECT * FROM users WHERE email = $1', [cleanEmail(email)]);
    return user;
  }

  const sessionValues = (token: string) => [hashToken(token), now() + SESSION_DAYS * DAY_MS, now()];

  /**
   * Finds, adds or changes a person, and starts a session for them in the same statement.
   *
   * `person` is SQL that returns an id, a name and an email. Its values are $4, $5 and so on. When it
   * returns no row, nobody signs in. `before` is more SQL for the same statement.
   */
  async function startSession(
    person: string,
    values: unknown[],
    before = '',
  ): Promise<Session | null> {
    const token = newToken();
    const [user] = await db<User>(
      `WITH ${before} person AS (${person}), ${ADD_SESSION} SELECT id, name, email FROM person`,
      [...sessionValues(token), ...values],
    );
    return user ? { token, user } : null;
  }

  /** null when the email already has an account. */
  const addUser = (user: { name: string; email: string; password?: string; googleId?: string }) =>
    startSession(
      // Without a password $7 is NULL, and so is the hash.
      `INSERT INTO users (id, name, email, hash, google_id, created_at)
       VALUES ($4, $5, $6, crypt($7, ${NEW_SALT}), $8, $3) ON CONFLICT DO NOTHING
       RETURNING id, name, email`,
      [
        randomUUID(),
        user.name.trim(),
        cleanEmail(user.email),
        user.password === undefined ? null : shorten(user.password),
        user.googleId ?? null,
      ],
    );

  return {
    /** null when the email already has an account. */
    signUp: (form: AccountForm): Promise<Session | null> => addUser(form),

    /** null when the email or the password is wrong. It does not say which one. */
    async signIn(form: Omit<AccountForm, 'name'>): Promise<Session | 'use-google' | null> {
      const password = shorten(form.password);
      const token = newToken();
      // Hashes even without a user, so the reply time does not show which emails have an account.
      const [user] = await db<UserRow & { tried: string }>(
        `WITH found AS (
           SELECT id, name, email, salt, hash,
             crypt($5, CASE WHEN hash LIKE '$2%' THEN hash ELSE ${NEW_SALT} END) AS tried
           FROM (SELECT 1) AS one LEFT JOIN users ON email = $4),
         person AS (SELECT id FROM found WHERE salt IS NULL AND tried = hash), ${ADD_SESSION}
         SELECT * FROM found`,
        [...sessionValues(token), cleanEmail(form.email), password],
      );
      const { id, name, email, salt, hash, tried } = user;
      if (!id) return null;
      if (!hash) return 'use-google';
      if (!salt) return tried === hash ? { token, user: { id, name, email } } : null;
      if (!(await isOldPassword(form.password, salt, hash))) return null;
      return startSession(
        `UPDATE users SET salt = NULL, hash = crypt($5, ${NEW_SALT}) WHERE id = $4
         RETURNING id, name, email`,
        [id, password],
      );
    },

    /** A new code for someone who forgot the password. null when nobody has this email. */
    async startReset(email: string): Promise<{ code: string; user: User } | null> {
      const user = await findUser(email);
      if (!user) return null;
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await db(
        `INSERT INTO resets (user_id, code_hash, tries, ends_at) VALUES ($1, $2, 0, $3)
         ON CONFLICT (user_id) DO UPDATE SET
           code_hash = excluded.code_hash, tries = 0, ends_at = excluded.ends_at`,
        [user.id, hashToken(`${user.id}:${code}`), now() + CODE_MS],
      );
      return { code, user: { id: user.id, name: user.name, email: user.email } };
    },

    /**
     * Sets the new password and signs in. The code came by email, so the person owns the address.
     * Everyone else who is signed in to this account has to sign in again.
     */
    async finishReset(email: string, code: string, password: string): Promise<Session | null> {
      // Counts the try in the same statement, so many guesses at once can't slip past the limit.
      const [reset] = await db<{ user_id: string; code_hash: string }>(
        `UPDATE resets SET tries = tries + 1
         WHERE user_id = (SELECT id FROM users WHERE email = $1) AND ends_at > $2 AND tries < $3
         RETURNING user_id, code_hash`,
        [cleanEmail(email), now(), CODE_TRIES],
      );
      if (!reset || hashToken(`${reset.user_id}:${code}`) !== reset.code_hash) return null;
      return startSession(
        `UPDATE users SET salt = NULL, hash = crypt($6, ${NEW_SALT})
         WHERE id = (SELECT user_id FROM used) RETURNING id, name, email`,
        [reset.user_id, reset.code_hash, shorten(password)],
        `used AS (DELETE FROM resets WHERE user_id = $4 AND code_hash = $5 RETURNING user_id),
         closed AS (DELETE FROM sessions WHERE user_id = (SELECT user_id FROM used)),`,
      );
    },

    /**
     * 'password' when the email belongs to an account that we can't hand over, and null when this
     * code was used before.
     */
    async signInWithGoogle(
      profile: GoogleProfile,
      code: string,
    ): Promise<Session | 'password' | null> {
      const { googleId, email, name, ownsEmail } = profile;
      const token = newToken();
      const [first] = await db<User & { is_new_code: boolean }>(
        `WITH used AS (INSERT INTO tries (id, count, ends_at) VALUES ($4, 1, $5)
                       ON CONFLICT DO NOTHING RETURNING id),
         person AS (SELECT id, name, email FROM users
                    WHERE google_id = $6 AND EXISTS (SELECT 1 FROM used)), ${ADD_SESSION}
         SELECT EXISTS (SELECT 1 FROM used) AS is_new_code, person.*
         FROM (SELECT 1) AS one LEFT JOIN person ON TRUE`,
        [...sessionValues(token), hashToken(`google:${code}`), now() + DAY_MS, googleId],
      );
      if (!first.is_new_code) return null;
      if (first.id) return { token, user: { id: first.id, name: first.name, email: first.email } };

      const added = await addUser({ name, email, googleId });
      if (added) return added;

      // We never checked who made the password account, but Google knows whose email this is. The
      // password and the open sessions go, so a stranger who signed up first is locked out.
      const moved =
        ownsEmail &&
        (await startSession(
          `UPDATE users SET google_id = $5, salt = NULL, hash = NULL
           WHERE email = $4 AND google_id IS NULL RETURNING id, name, email`,
          [cleanEmail(email), googleId],
          `closed AS (DELETE FROM sessions WHERE user_id =
             (SELECT id FROM users WHERE email = $4 AND google_id IS NULL)),`,
        ));
      return moved || 'password';
    },

    async signOut(token: string): Promise<void> {
      await db('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
    },

    /** Removes the person, and with them the sessions and saved trips. */
    async deleteUser(id: string): Promise<void> {
      await db('DELETE FROM users WHERE id = $1', [id]);
    },

    async getUser(token: string): Promise<User | null> {
      const [user] = await db<User>(
        `SELECT users.id, users.name, users.email FROM sessions
         JOIN users ON users.id = sessions.user_id
         WHERE sessions.token_hash = $1 AND sessions.expires_at > $2`,
        [hashToken(token), now()],
      );
      return user ?? null;
    },
  };
}
