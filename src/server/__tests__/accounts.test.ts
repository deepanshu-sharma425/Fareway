/** @jest-environment node */
import { checkSignIn, checkSignUp } from '@/lib/account';

import { createAccounts } from '../accounts';
import type { Session } from '../accounts';
import { openDb } from '../db';
import { createLimiter } from '../limit';

const ASHA = { name: ' Asha ', email: 'Asha@Example.com ', password: 'mountain-road' };

function setUp() {
  const clock = { time: 1_000_000 };
  return { clock, accounts: createAccounts(openDb(':memory:'), () => clock.time) };
}

describe('accounts', () => {
  it('signs up, signs in and signs out', async () => {
    const { accounts } = setUp();
    const first = await accounts.signUp(ASHA);
    expect(first?.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });

    const again = { email: 'ASHA@example.com', password: ASHA.password };
    const second = (await accounts.signIn(again)) as Session;
    expect(second.user).toEqual(first?.user);
    expect(second.token).not.toBe(first?.token);

    accounts.signOut(second.token);
    expect(accounts.getUser(second.token)).toBeNull();
    expect(accounts.getUser(first!.token)).toEqual(first?.user);
  });

  it('refuses a second account with the same email, also when both arrive together', async () => {
    const { accounts } = setUp();
    const results = await Promise.all([accounts.signUp(ASHA), accounts.signUp(ASHA)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await accounts.signUp({ ...ASHA, email: 'asha@example.com' })).toBeNull();
  });

  it('refuses a wrong password and an unknown email', async () => {
    const { accounts } = setUp();
    await accounts.signUp(ASHA);
    expect(await accounts.signIn({ email: ASHA.email, password: 'wrong' })).toBeNull();
    expect(await accounts.signIn({ email: 'x@y.in', password: ASHA.password })).toBeNull();
    expect(accounts.getUser('made-up')).toBeNull();
  });

  it('ends a session after 60 days', async () => {
    const { accounts, clock } = setUp();
    const session = await accounts.signUp(ASHA);
    clock.time += 59 * 86_400_000;
    expect(accounts.getUser(session!.token)).not.toBeNull();
    clock.time += 2 * 86_400_000;
    expect(accounts.getUser(session!.token)).toBeNull();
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
});

describe('createLimiter', () => {
  it('allows a few tries, then waits for the window to pass', () => {
    let time = 0;
    const limiter = createLimiter(2, 1000, () => time);
    limiter.count('a');
    limiter.count('a');
    expect(limiter.isAllowed('a')).toBe(false);
    expect(limiter.isAllowed('b')).toBe(true);
    time = 1001;
    expect(limiter.isAllowed('a')).toBe(true);
  });
});
