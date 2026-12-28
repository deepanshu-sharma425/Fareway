import { once } from 'node:events';
import { MessageChannel, Worker } from 'node:worker_threads';

import { createTables } from '../db';
import type { Db } from '../db';

/**
 * A real Postgres in memory. Jest changes the globals inside a test, and Postgres does not start
 * there, so it runs in a thread of its own. Starting one takes a second, so a test file shares it.
 */
const POSTGRES = `
  const { parentPort } = require('node:worker_threads');
  const { PGlite } = require(${JSON.stringify(require.resolve('@electric-sql/pglite'))});
  const { pgcrypto } = require(${JSON.stringify(require.resolve('@electric-sql/pglite/contrib/pgcrypto'))});
  const server = new PGlite({ extensions: { pgcrypto } });
  parentPort.on('message', async ({ port, statement, values }) => {
    try {
      port.postMessage({ rows: (await server.query(statement, values)).rows });
    } catch (error) {
      port.postMessage({ problem: String(error), code: error.code });
    }
  });
`;

let worker: Worker | undefined;

export async function openTestDb(): Promise<Db> {
  const postgres = (worker ??= new Worker(POSTGRES, { eval: true }));
  const db = (async (statement, values = []) => {
    const { port1, port2 } = new MessageChannel();
    postgres.postMessage({ port: port2, statement, values }, [port2]);
    const [{ rows, problem, code }] = await once(port1, 'message');
    port1.close();
    if (problem) throw Object.assign(new Error(problem), { code });
    return rows;
  }) as Db;
  await createTables(db);
  await db('TRUNCATE users, sessions, trips, groups, votes, resets, tries');
  return db;
}

afterAll(() => worker?.terminate());
