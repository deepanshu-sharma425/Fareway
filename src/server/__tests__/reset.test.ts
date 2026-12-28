/** @jest-environment node */
import { checkNewPassword, cleanCode } from '@/lib/account';

import { createAccounts } from '../accounts';
import type { Session } from '../accounts';
import { codeEmail, createMailer } from '../email';
import { openTestDb } from './testDb';

const ASHA = { name: 'Asha', email: 'asha@example.com', password: 'mountain-road' };

async function setUp() {
  const clock = { time: 1_000_000 };
  const accounts = createAccounts(await openTestDb(), () => clock.time);
  const first = (await accounts.signUp(ASHA))!;
  return { clock, accounts, first };
}

/** Some other code of six digits. */
const wrong = (code: string) => (code === '111111' ? '222222' : '111111');

describe('a forgotten password', () => {
  it('sets a new one with the code, and closes every other session', async () => {
    const { accounts, first } = await setUp();
    const reset = (await accounts.startReset(' ASHA@example.com'))!;
    expect(reset.code).toMatch(/^\d{6}$/);
    expect(reset.user).toEqual(first.user);

    const session = (await accounts.finishReset(ASHA.email, reset.code, 'new-mountain'))!;
    expect(session.user).toEqual(first.user);
    expect(await accounts.getUser(session.token)).toEqual(first.user);
    expect(await accounts.getUser(first.token)).toBeNull();
    expect(await accounts.signIn(ASHA)).toBeNull();
    const again = await accounts.signIn({ email: ASHA.email, password: 'new-mountain' });
    expect((again as Session).user).toEqual(first.user);
  });

  it('works once, and also when two requests come together', async () => {
    const { accounts } = await setUp();
    const { code } = (await accounts.startReset(ASHA.email))!;
    const both = await Promise.all([
      accounts.finishReset(ASHA.email, code, 'new-mountain'),
      accounts.finishReset(ASHA.email, code, 'other-mountain'),
    ]);
    expect(both.filter(Boolean)).toHaveLength(1);
    expect(await accounts.finishReset(ASHA.email, code, 'third-mountain')).toBeNull();
  });

  it('ends after 15 minutes', async () => {
    const { accounts, clock } = await setUp();
    const { code } = (await accounts.startReset(ASHA.email))!;
    clock.time += 16 * 60_000;
    expect(await accounts.finishReset(ASHA.email, code, 'new-mountain')).toBeNull();
    expect(((await accounts.signIn(ASHA)) as Session).user.name).toBe('Asha');
  });

  it('allows five guesses, and a new code replaces the old one', async () => {
    const { accounts } = await setUp();
    const { code } = (await accounts.startReset(ASHA.email))!;
    for (let index = 0; index < 5; index += 1) {
      expect(await accounts.finishReset(ASHA.email, wrong(code), 'new-mountain')).toBeNull();
    }
    expect(await accounts.finishReset(ASHA.email, code, 'new-mountain')).toBeNull();
    const next = (await accounts.startReset(ASHA.email))!;
    if (next.code !== code) {
      expect(await accounts.finishReset(ASHA.email, code, 'new-mountain')).toBeNull();
    }
    expect(await accounts.finishReset(ASHA.email, next.code, 'new-mountain')).not.toBeNull();
  });

  it('does nothing for an unknown email, or for the code of someone else', async () => {
    const { accounts } = await setUp();
    expect(await accounts.startReset('nobody@example.com')).toBeNull();
    await accounts.signUp({ ...ASHA, email: 'ravi@example.com' });
    const { code } = (await accounts.startReset(ASHA.email))!;
    expect(await accounts.finishReset('ravi@example.com', code, 'new-mountain')).toBeNull();
  });

  it('gives a password to someone who only used Google', async () => {
    const { accounts } = await setUp();
    await accounts.signInWithGoogle(
      { googleId: 'g1', email: 'ravi@gmail.com', name: 'Ravi', ownsEmail: true },
      'code',
    );
    const { code } = (await accounts.startReset('ravi@gmail.com'))!;
    expect(await accounts.finishReset('ravi@gmail.com', code, 'new-mountain')).not.toBeNull();
    const session = await accounts.signIn({ email: 'ravi@gmail.com', password: 'new-mountain' });
    expect((session as Session).user.name).toBe('Ravi');
  });
});

test('codes and passwords from the form', () => {
  expect(cleanCode(' 123 456 ')).toBe('123456');
  expect(checkNewPassword('short')).toBe('Use 8 characters or more');
  expect(checkNewPassword('long enough')).toBeUndefined();
  expect(checkNewPassword('x'.repeat(201))).toBe('This password is too long');
});

describe('the email', () => {
  const email = {
    to: { name: 'Asha', email: ASHA.email },
    ...codeEmail('en', 'Asha', '012345'),
  };

  it('goes to Brevo with the key in a header', async () => {
    const ask = jest.fn(async (_address: string | URL | Request, _options?: RequestInit) =>
      Response.json({ messageId: '1' }, { status: 201 }),
    );
    expect(await createMailer('secret', 'app@example.com', ask)(email)).toBe(true);
    const [address, options] = ask.mock.calls[0];
    expect(address).toBe('https://api.brevo.com/v3/smtp/email');
    expect(options?.headers).toMatchObject({ 'api-key': 'secret' });
    const body = JSON.parse(String(options?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      sender: { name: 'Fareway', email: 'app@example.com' },
      to: [{ name: 'Asha', email: ASHA.email }],
      subject: '012345 is your Fareway code',
    });
    expect(body.textContent).toContain('012345');
    expect(codeEmail('hi', 'आशा', '012345').text).toContain('012345');
  });

  it('says when Brevo refuses it or does not answer', async () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    const refuse = async () => Response.json({ code: 'unauthorized' }, { status: 401 });
    expect(await createMailer('secret', 'app@example.com', refuse)(email)).toBe(false);
    const fail = async () => {
      throw new Error('offline');
    };
    expect(await createMailer('secret', 'app@example.com', fail)(email)).toBe(false);
    expect(JSON.stringify(quiet.mock.calls)).not.toContain('secret');
    quiet.mockRestore();
  });
});
