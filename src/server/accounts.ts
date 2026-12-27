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

  /** One statement, because the database can be far away. */
  async function startSession(userId: string): Promise<Session> {
    const token = newToken();
    const [user] = await db<User>(
      `WITH old AS (DELETE FROM sessions WHERE expires_at < $4),
            added AS (INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3))
       SELECT id, name, email FROM users WHERE id = $2`,
      [hashToken(token), userId, now() + SESSION_DAYS * DAY_MS, now()],
    );
    return { token, user };
  }

  /** Returns the new id, or null when the email already has an account. */
  async function addUser(user: {
    name: string;
    email: string;
    password?: string;
    googleId?: string;
  }): Promise<string | null> {
    const added = await db<{ id: string }>(
      // Without a password $4 is NULL, and so is the hash.
      `INSERT INTO users (id, name, email, hash, google_id, created_at)
       VALUES ($1, $2, $3, crypt($4, ${NEW_SALT}), $5, $6) ON CONFLICT DO NOTHING RETURNING id`,
      [
        randomUUID(),
        user.name.trim(),
        cleanEmail(user.email),
        user.password === undefined ? null : shorten(user.password),
        user.googleId ?? null,
        now(),
      ],
    );
    return added[0]?.id ?? null;
  }

  return {
    startSession,

    /** null when the email already has an account. */
    async signUp(form: AccountForm): Promise<Session | null> {
      const id = await addUser(form);
      return id ? startSession(id) : null;
    },

    /** null when the email or the password is wrong. It does not say which one. */
    async signIn(form: Omit<AccountForm, 'name'>): Promise<Session | 'use-google' | null> {
      const password = shorten(form.password);
      // Hashes even without a user, so the reply time does not show which emails have an account.
      const [user] = await db<{ id: string | null; salt: string; hash: string; tried: string }>(
        `SELECT id, salt, hash,
           crypt($2, CASE WHEN hash LIKE '$2%' THEN hash ELSE ${NEW_SALT} END) AS tried
         FROM (SELECT 1) AS one LEFT JOIN users ON email = $1`,
        [cleanEmail(form.email), password],
      );
      if (!user.id) return null;
      if (!user.hash) return 'use-google';
      if (user.salt) {
        if (!(await isOldPassword(form.password, user.salt, user.hash))) return null;
        await db(`UPDATE users SET salt = NULL, hash = crypt($2, ${NEW_SALT}) WHERE id = $1`, [
          user.id,
          password,
        ]);
      } else if (user.tried !== user.hash) return null;
      return startSession(user.id);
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
      const [changed] = await db<{ id: string }>(
        `WITH used AS (DELETE FROM resets WHERE user_id = $1 AND code_hash = $2 RETURNING user_id),
              closed AS (DELETE FROM sessions WHERE user_id = (SELECT user_id FROM used))
         UPDATE users SET salt = NULL, hash = crypt($3, ${NEW_SALT})
         WHERE id = (SELECT user_id FROM used) RETURNING id`,
        [reset.user_id, reset.code_hash, shorten(password)],
      );
      return changed ? startSession(changed.id) : null;
    },

    /** Returns the user id, or null when the email belongs to an account we can't hand over. */
    async findOrAddGoogleUser(profile: GoogleProfile): Promise<string | null> {
      const { googleId, email, name, ownsEmail } = profile;
      const [known] = await db<{ id: string }>('SELECT id FROM users WHERE google_id = $1', [
        googleId,
      ]);
      if (known) return known.id;

      const sameEmail = await findUser(email);
      if (!sameEmail) return addUser({ name, email, googleId });
      if (!ownsEmail || sameEmail.google_id) return null;

      // We never checked who made the password account, but Google knows whose email this is. The
      // password and the open sessions go, so a stranger who signed up first is locked out.
      const [moved] = await db<{ id: string }>(
        `WITH closed AS (DELETE FROM sessions WHERE user_id = $2)
         UPDATE users SET google_id = $1, salt = NULL, hash = NULL
         WHERE id = $2 AND google_id IS NULL RETURNING id`,
        [googleId, sameEmail.id],
      );
      return moved?.id ?? null;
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
