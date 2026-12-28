/** @jest-environment node */
import { withTables } from '../db';
import type { Db } from '../db';
import { openTestDb } from './testDb';

describe('missing tables', () => {
  it('makes them, and then answers the question', async () => {
    const db = await openTestDb();
    await db('DROP TABLE votes, resets');
    const statements: string[] = [];
    const run = (async (statement, values) => {
      statements.push(statement);
      return db(statement, values);
    }) as Db;
    const open = withTables(run);
    const both = await Promise.all([open('SELECT * FROM votes'), open('SELECT * FROM resets')]);
    expect(both).toEqual([[], []]);
    // Two questions at once make the tables once.
    expect(statements.filter((text) => text.includes('TABLE IF NOT EXISTS votes'))).toHaveLength(1);
  });

  it('asks nothing extra when they are there', async () => {
    const run = jest.fn(await openTestDb());
    await withTables(run as unknown as Db)('SELECT 1');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('passes every other mistake on', async () => {
    const open = withTables(await openTestDb());
    await expect(open('SELECT 1 / 0')).rejects.toThrow('division by zero');
    await expect(open('SELEC 1')).rejects.toThrow('syntax error');
  });
});
