/** @jest-environment node */
import { randomBytes, scryptSync } from 'node:crypto';

import { checkSignIn, checkSignUp, initialOf } from '@/lib/account';

import { createAccounts } from '../accounts';
import type { Session } from '../accounts';
import { createLimiter } from '../limit';

import { openTestDb } from './testDb';

const ASHA = { name: ' Asha ', email: 'Asha@Example.com ', password: 'mountain-road' };

async function setUp() {
  const clock = { time: 1_000_000 };
  return { clock, accounts: createAccounts(await openTestDb(), () => clock.time) };
}

describe('accounts', () => {
  it('signs up, signs in and signs out', async () => {
    const { accounts } = await setUp();
    const first = await accounts.signUp(ASHA);
    expect(first?.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });

    const again = { email: 'ASHA@example.com', password: ASHA.password };
    const second = (await accounts.signIn(again)) as Session;
    expect(second.user).toEqual(first?.user);
    expect(second.token).not.toBe(first?.token);

    await accounts.signOut(second.token);
    expect(await accounts.getUser(second.token)).toBeNull();
    expect(await accounts.getUser(first!.token)).toEqual(first?.user);
  });

  it('refuses a second account with the same email, also when both arrive together', async () => {
    const { accounts } = await setUp();
    const results = await Promise.all([accounts.signUp(ASHA), accounts.signUp(ASHA)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await accounts.signUp({ ...ASHA, email: 'asha@example.com' })).toBeNull();
  });

  it('refuses a wrong password and an unknown email', async () => {
    const { accounts } = await setUp();
    await accounts.signUp(ASHA);
    expect(await accounts.signIn({ email: ASHA.email, password: 'wrong' })).toBeNull();
    expect(await accounts.signIn({ email: 'x@y.in', password: ASHA.password })).toBeNull();
    expect(await accounts.getUser('made-up')).toBeNull();
  });

  it('ends a session after 60 days', async () => {
    const { accounts, clock } = await setUp();
    const session = await accounts.signUp(ASHA);
    clock.time += 59 * 86_400_000;
    expect(await accounts.getUser(session!.token)).not.toBeNull();
    clock.time += 2 * 86_400_000;
    expect(await accounts.getUser(session!.token)).toBeNull();
  });
});

describe('form rules', () => {
  it('checks each field', () => {
    expect(checkSignUp({ name: '', email: 'asha', password: 'short' })).toEqual({
      name: expect.any(String),
      email: expect.any(String),
      password: 'Use 8 characters or more',
    });
    expect(checkSignUp(ASHA)).toEqual({});
    // An old short password must still get to the server.
    expect(checkSignIn({ email: 'a@b.in', password: 'short' })).toEqual({});
  });

  it('finds the letter that stands for a person', () => {
    expect(['asha verma', ' Ravi', 'मीरा', '😀 Joy', ''].map(initialOf)).toEqual([
      'A',
      'R',
      'म',
      '😀',
      '',
    ]);
  });
});

describe('an account with the old kind of hash', () => {
  it('opens with the same password, and gets the new kind', async () => {
    const db = await openTestDb();
    const accounts = createAccounts(db);
    const salt = randomBytes(16);
    const hash = scryptSync(ASHA.password, salt, 32, { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 26 });
    await db(
      `INSERT INTO users (id, name, email, salt, hash, created_at)
       VALUES ('old', 'Asha', 'asha@example.com', $1, $2, 0)`,
      [salt.toString('base64'), hash.toString('base64')],
    );
    expect(await accounts.signIn({ ...ASHA, password: 'mountain-roads' })).toBeNull();
    for (const round of [1, 2]) {
      expect(await accounts.signIn(ASHA)).toMatchObject({ user: { id: 'old' } });
      expect(await accounts.signIn({ ...ASHA, password: `wrong-${round}` })).toBeNull();
      const [user] = await db<{ salt: null; hash: string }>('SELECT salt, hash FROM users');
      expect(user).toEqual({ salt: null, hash: expect.stringMatching(/^\$2a\$11\$.{53}$/) });
    }
  });
});

describe('createLimiter', () => {
  it('allows a few tries, then waits for the window to pass', async () => {
    const db = await openTestDb();
    let time = 0;
    const limiter = createLimiter(db, 'test', 2, 1000, () => time);
    // All at once, like someone who tries to slip past the limit.
    const tries = await Promise.all([1, 2, 3, 4].map(() => limiter.take('a')));
    expect(tries.filter(Boolean)).toHaveLength(2);
    expect(await limiter.take('b')).toBe(true);
    expect(await createLimiter(db, 'other', 2, 1000, () => time).take('a')).toBe(true);
    time = 1001;
    expect(await limiter.take('a')).toBe(true);
    // Old counts of other people are gone.
    expect(await db('SELECT id FROM tries')).toHaveLength(1);
  });

  it('starts again after a clear', async () => {
    const limiter = createLimiter(await openTestDb(), 'test', 1, 1000, () => 0);
    expect(await limiter.take('a')).toBe(true);
    expect(await limiter.take('a')).toBe(false);
    await limiter.clear('a');
    expect(await limiter.take('a')).toBe(true);
  });
});
