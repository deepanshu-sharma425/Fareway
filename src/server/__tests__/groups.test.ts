import { cleanName, leaderOf, readGroupBody, standings } from '@/lib/group';
import { readPlan } from '@/lib/plan';

import { createAccounts } from '../accounts';
import type { Db } from '../db';
import { createGroups } from '../groups';
import { openTestDb } from './testDb';

const PLAN = { from: 'delhi', days: 5, budget: 20_000, month: 1, travellers: 4 };
const ANNA = 'a'.repeat(30);
const RAVI = 'b'.repeat(30);

describe('readGroupBody', () => {
  test('keeps two to four real places, and never what the person typed', () => {
    const body = { ...PLAN, wish: 'with my doctor', places: ['manali', 'goa', 'manali'] };
    const group = readGroupBody(body)!;
    expect(group.places).toEqual(['manali', 'goa']);
    expect(group.plan.wish).toBe('');
    expect(readGroupBody({ ...PLAN, places: ['manali'] })).toBeNull();
    expect(readGroupBody({ ...PLAN, places: ['manali', 'delhi', 'atlantis', 7] })).toBeNull();
    expect(readGroupBody({ ...PLAN, places: 'manali,goa' })).toBeNull();
    expect(readGroupBody(null)).toBeNull();
  });
});

test('cleanName makes one short line', () => {
  expect(cleanName('  Asha \n\u0000 Verma ')).toBe('Asha Verma');
  expect(cleanName('आशा')).toBe('आशा');
  expect(cleanName('x'.repeat(80))).toHaveLength(30);
  expect(cleanName(5)).toBe('');
});

describe('createGroups', () => {
  let db: Db;
  let owner: string;
  let time = 1_000_000;
  const now = () => time;
  const group = { plan: readPlan(PLAN), places: ['manali', 'goa'] };

  beforeEach(async () => {
    db = await openTestDb();
    time = 1_000_000;
    const { user } = (await createAccounts(db).signUp({
      name: 'Asha Verma',
      email: 'asha@example.com',
      password: 'mountain-road',
    }))!;
    owner = user.id;
  });

  test('friends vote without an account, and each sees their own vote', async () => {
    const groups = createGroups(db, now);
    const id = await groups.create(owner, group);
    expect(await groups.find(id, ANNA)).toMatchObject({
      by: 'Asha',
      places: ['manali', 'goa'],
      votes: [],
      mine: null,
    });
    expect(await groups.vote(id, ANNA, 'Anna', 'goa')).toBe(true);
    time += 1;
    expect(await groups.vote(id, RAVI, 'Ravi', 'manali')).toBe(true);
    const found = (await groups.find(id, RAVI))!;
    expect(found.votes).toEqual([
      { name: 'Anna', place: 'goa' },
      { name: 'Ravi', place: 'manali' },
    ]);
    expect(found.mine).toBe('manali');
    expect(leaderOf(standings(found))).toBeNull();
  });

  test('a second vote from the same device replaces the first', async () => {
    const groups = createGroups(db, now);
    const id = await groups.create(owner, group);
    await groups.vote(id, ANNA, 'Anna', 'goa');
    await groups.vote(id, ANNA, 'Anna B', 'manali');
    const found = (await groups.find(id, ANNA))!;
    expect(found.votes).toEqual([{ name: 'Anna B', place: 'manali' }]);
    expect(leaderOf(standings(found))?.place.id).toBe('manali');
  });

  test('other places, wrong links and too many voters do not count', async () => {
    const groups = createGroups(db, now);
    const id = await groups.create(owner, group);
    expect(await groups.vote(id, ANNA, 'Anna', 'leh')).toBe(false);
    expect(await groups.vote('nothing', ANNA, 'Anna', 'goa')).toBe(false);
    expect(await groups.find('nothing', ANNA)).toBeNull();
    for (let index = 0; index < 30; index += 1) {
      await groups.vote(id, `${index}`.padStart(30, 'c'), 'Friend', 'goa');
    }
    expect(await groups.vote(id, ANNA, 'Anna', 'goa')).toBe(false);
    // Someone who has voted can still change their mind.
    expect(await groups.vote(id, '0'.padStart(30, 'c'), 'Friend', 'manali')).toBe(true);
  });

  test('a vote ends after two months, and with the account', async () => {
    const groups = createGroups(db, now);
    const id = await groups.create(owner, group);
    await groups.vote(id, ANNA, 'Anna', 'goa');
    time += 61 * 24 * 60 * 60 * 1000;
    expect(await groups.find(id, ANNA)).toBeNull();
    await groups.create(owner, group);
    expect(await db('SELECT * FROM votes')).toHaveLength(0);
    await db('DELETE FROM users');
    expect(await db('SELECT * FROM groups')).toHaveLength(0);
  });
});
