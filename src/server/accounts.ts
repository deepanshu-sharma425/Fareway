import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';

import { cleanEmail } from '@/lib/account';
import type { AccountForm, User } from '@/lib/account';

import { hashToken, newToken } from './db';
import type { Db } from './db';

const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_DAYS = 60;

/** About 100 ms and 32 MB per password, which makes guessing slow. */
const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const hashPassword = (password: string, salt: Uint8Array) =>
  new Promise<Buffer>((done, fail) => {
    scrypt(password.normalize('NFKC'), salt, 32, SCRYPT, (error, hash) =>
      error ? fail(error) : done(hash),
    );
  });

interface UserRow extends User {
  /** Both in base64. */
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
    salt?: Buffer;
    hash?: Buffer;
    googleId?: string;
  }): Promise<string | null> {
    const added = await db<{ id: string }>(
      `INSERT INTO users (id, name, email, salt, hash, google_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING RETURNING id`,
      [
        randomUUID(),
        user.name.trim(),
        cleanEmail(user.email),
        user.salt?.toString('base64') ?? null,
        user.hash?.toString('base64') ?? null,
        user.googleId ?? null,
        now(),
      ],
    );
    return added[0]?.id ?? null;
  }

  return {
    startSession,

    /** null when the email already has an account. */
    async signUp({ name, email, password }: AccountForm): Promise<Session | null> {
      if (await findUser(email)) return null;
      const salt = randomBytes(16);
      const id = await addUser({ name, email, salt, hash: await hashPassword(password, salt) });
      return id ? startSession(id) : null;
    },

    /** null when the email or the password is wrong. It does not say which one. */
    async signIn(form: Omit<AccountForm, 'name'>): Promise<Session | 'use-google' | null> {
      const user = await findUser(form.email);
      if (user && !user.hash) return 'use-google';
      // Hash even without a user, so the reply time does not show which emails have an account.
      const salt = user?.salt ? Buffer.from(user.salt, 'base64') : randomBytes(16);
      const hash = await hashPassword(form.password, salt);
      const isRight = user?.hash && timingSafeEqual(hash, Buffer.from(user.hash, 'base64'));
      return isRight ? startSession(user.id) : null;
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
