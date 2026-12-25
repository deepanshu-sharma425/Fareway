import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

export function openDb(file: string): Db {
  if (file !== ':memory:') mkdirSync(dirname(resolve(file)), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    -- salt and hash are empty when the person only uses Google.
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      salt BLOB,
      hash BLOB,
      google_id TEXT UNIQUE,
      created_at INTEGER NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions (user_id);

    -- One visit to Google. user_id and code_hash are filled in when Google sends the person back.
    CREATE TABLE IF NOT EXISTS google_visits (
      state TEXT PRIMARY KEY,
      secret_hash TEXT NOT NULL,
      nonce TEXT NOT NULL,
      verifier TEXT NOT NULL,
      return_to TEXT NOT NULL,
      user_id TEXT REFERENCES users (id) ON DELETE CASCADE,
      code_hash TEXT UNIQUE,
      expires_at INTEGER NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      from_id TEXT NOT NULL,
      to_id TEXT NOT NULL,
      month INTEGER NOT NULL,
      travellers INTEGER NOT NULL,
      route TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (user_id, from_id, to_id, month, travellers, route)
    ) STRICT;
  `);
  return db;
}

/** A random text that nobody can guess. */
export const newToken = () => randomBytes(32).toString('base64url');

/** The database only holds hashes of tokens, so a leaked file does not sign anyone in. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
