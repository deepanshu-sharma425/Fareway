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
  salt: Uint8Array | null;
  hash: Uint8Array | null;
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
  const findUser = (email: string) =>
    db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail(email)) as unknown as
      UserRow | undefined;

  function startSession(userId: string): Session {
    const user = db
      .prepare('SELECT id, name, email FROM users WHERE id = ?')
      .get(userId) as unknown as User;
    const token = newToken();
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
      hashToken(token),
      user.id,
      now() + SESSION_DAYS * DAY_MS,
    );
    return { token, user: { id: user.id, name: user.name, email: user.email } };
  }

  /** Returns the new id, or null when the email already has an account. */
  function addUser(user: {
    name: string;
    email: string;
    salt?: Uint8Array;
    hash?: Uint8Array;
    googleId?: string;
  }): string | null {
    const id = randomUUID();
    const { changes } = db
      .prepare(
        `INSERT INTO users (id, name, email, salt, hash, google_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
      )
      .run(
        id,
        user.name.trim(),
        cleanEmail(user.email),
        user.salt ?? null,
        user.hash ?? null,
        user.googleId ?? null,
        now(),
      );
    return changes === 1 ? id : null;
  }

  return {
    startSession,

    /** null when the email already has an account. */
    async signUp({ name, email, password }: AccountForm): Promise<Session | null> {
      if (findUser(email)) return null;
      const salt = randomBytes(16);
      const id = addUser({ name, email, salt, hash: await hashPassword(password, salt) });
      return id ? startSession(id) : null;
    },

    /** null when the email or the password is wrong. It does not say which one. */
    async signIn(form: Omit<AccountForm, 'name'>): Promise<Session | 'use-google' | null> {
      const user = findUser(form.email);
      if (user && !user.hash) return 'use-google';
      // Hash even without a user, so the reply time does not show which emails have an account.
      const hash = await hashPassword(form.password, user?.salt ?? randomBytes(16));
      return user?.hash && timingSafeEqual(hash, user.hash) ? startSession(user.id) : null;
    },

    /** Returns the user id, or null when the email belongs to an account we can't hand over. */
    findOrAddGoogleUser({ googleId, email, name, ownsEmail }: GoogleProfile): string | null {
      const known = db.prepare('SELECT id FROM users WHERE google_id = ?').get(googleId) as
        { id: string } | undefined;
      if (known) return known.id;

      const sameEmail = findUser(email);
      if (!sameEmail) return addUser({ name, email, googleId });
      if (!ownsEmail || sameEmail.google_id) return null;

      // We never checked who made the password account, but Google knows whose email this is. The
      // password and the open sessions go, so a stranger who signed up first is locked out.
      db.prepare('UPDATE users SET google_id = ?, salt = NULL, hash = NULL WHERE id = ?').run(
        googleId,
        sameEmail.id,
      );
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(sameEmail.id);
      return sameEmail.id;
    },

    signOut(token: string): void {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    },

    /** Removes the person, and with them the sessions and saved trips. */
    deleteUser(id: string): void {
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
    },

    getUser(token: string): User | null {
      const user = db
        .prepare(
          `SELECT users.id, users.name, users.email FROM sessions
           JOIN users ON users.id = sessions.user_id
           WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
        )
        .get(hashToken(token), now()) as unknown as User | undefined;
      return user ? { id: user.id, name: user.name, email: user.email } : null;
    },
  };
}
