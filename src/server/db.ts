import { createHash, randomBytes } from 'node:crypto';

import { neon } from '@neondatabase/serverless';

/** Runs one statement on Postgres. $1, $2 and so on stand for the values. */
export type Db = <Row = object>(statement: string, values?: unknown[]) => Promise<Row[]>;

const TABLES = [
  // Hashes passwords. See accounts.ts.
  'CREATE EXTENSION IF NOT EXISTS pgcrypto',
  // hash is empty when the person only uses Google. salt is only there for an old kind of hash.
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    salt TEXT,
    hash TEXT,
    google_id TEXT UNIQUE,
    created_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions (user_id)',
  // A code by email for someone who forgot the password. One for each person at a time.
  `CREATE TABLE IF NOT EXISTS resets (
    user_id TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    tries INTEGER NOT NULL,
    ends_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    position BIGINT GENERATED ALWAYS AS IDENTITY,
    user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    from_id TEXT NOT NULL,
    to_id TEXT NOT NULL,
    month INTEGER NOT NULL,
    travellers INTEGER NOT NULL,
    route TEXT NOT NULL,
    created_at BIGINT NOT NULL,
    UNIQUE (user_id, from_id, to_id, month, travellers, route)
  )`,
  // A few trips that friends vote on. plan is the answers as JSON, and places the ids of the trips.
  `CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    places TEXT NOT NULL,
    ends_at BIGINT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS groups_by_owner ON groups (owner_id)',
  `CREATE TABLE IF NOT EXISTS votes (
    group_id TEXT NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
    voter_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    place TEXT NOT NULL,
    voted_at BIGINT NOT NULL,
    PRIMARY KEY (group_id, voter_hash)
  )`,
  // How often someone tried something. See limit.ts.
  `CREATE TABLE IF NOT EXISTS tries (
    id TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    ends_at BIGINT NOT NULL
  )`,
];

export async function createTables(db: Db): Promise<void> {
  for (const table of TABLES) await db(table);
}

/** The names of Postgres for a missing table, column or function. */
const MISSING = ['42P01', '42703', '42883'];

/**
 * Makes the tables when a statement needs one that is not there. Asking first would make every
 * request of a new server wait, and the tables are only missing once.
 */
export function withTables(run: Db): Db {
  let ready: Promise<void> | null = null;

  return async (statement, values) => {
    try {
      return await run(statement, values);
    } catch (error) {
      if (!MISSING.includes((error as { code?: string }).code ?? '')) throw error;
    }
    ready ??= createTables(run)
      // Two servers that make the same table at the same moment get in each other's way once.
      .catch(() => createTables(run))
      .catch((error: unknown) => {
        // Try again with the next request.
        ready = null;
        throw error;
      });
    await ready;
    return run(statement, values);
  };
}

/** Connects to the Postgres database at this address. The tables are made when they are missing. */
export function openDb(address: string): Db {
  const sql = neon(address);
  const run = (async (statement, values) => {
    try {
      return await sql.query(statement, values);
    } catch (error) {
      // A lost connection. Only a question is asked again, because a change may have arrived.
      const isLost = error instanceof Error && error.message.startsWith('Error connecting');
      if (!isLost || !statement.trimStart().startsWith('SELECT')) throw error;
      return sql.query(statement, values);
    }
  }) as Db;
  return withTables(run);
}

/** A random text that nobody can guess. */
export const newToken = () => randomBytes(32).toString('base64url');

/** The database only holds hashes of tokens, so a leaked copy does not sign anyone in. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
