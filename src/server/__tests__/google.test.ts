/** @jest-environment node */
import { createAccounts } from '../accounts';
import type { Session } from '../accounts';
import { createGoogleSignIn, isAllowedByGoogle, isOurApp } from '../google';

import { openTestDb } from './testDb';

const ORIGIN = 'https://fareway.example';
const APP = 'fareway://google';
const ASHA = { sub: 'g-1', email: 'asha@gmail.com', email_verified: true, name: 'Asha Verma' };

/** A stand-in for Google's token endpoint. `claims` is who Google says it is. */
async function setUp(claims: object = ASHA, status = 200) {
  const clock = { time: 1_800_000_000_000 };
  const now = () => clock.time;
  const db = await openTestDb();
  const accounts = createAccounts(db, now);
  const sent: URLSearchParams[] = [];
  let nonce = '';
  const fetchFn = (async (_url: string, init: RequestInit) => {
    sent.push(new URLSearchParams(init.body as string));
    const payload = {
      iss: 'https://accounts.google.com',
      aud: 'client',
      exp: clock.time / 1000 + 3600,
      nonce,
      ...claims,
    };
    const token = `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.x`;
    return Response.json(status === 200 ? { id_token: token } : { error: 'nope' }, { status });
  }) as typeof fetch;
  const google = createGoogleSignIn({
    accounts,
    clientId: 'client',
    clientSecret: 'hush',
    fetchFn,
    now,
  });

  /** Begins a visit, and comes back from Google with a code. */
  async function visit(returnTo = APP) {
    const { url, secret } = await google.begin(ORIGIN, returnTo);
    const asked = new URL(url).searchParams;
    nonce = asked.get('nonce')!;
    const state = asked.get('state')!;
    const next = await google.callback(ORIGIN, new URLSearchParams({ state, code: 'from-google' }));
    const params = new URL(next.replace('fareway://', 'https://app/')).searchParams;
    return { asked, secret, state, next, code: params.get('code'), error: params.get('error') };
  }
  /** The whole way, up to the session. */
  async function signIn() {
    const { code, secret } = await visit();
    return (await google.finish(code!, secret)) as Session;
  }
  return { accounts, google, visit, signIn, sent, clock };
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('sign in with Google', () => {
  it('makes an account the first time, and finds it the next time', async () => {
    const { google, visit, signIn, sent, accounts } = await setUp();
    const first = await visit();
    expect(first.asked.get('redirect_uri')).toBe(`${ORIGIN}/api/auth/google/callback`);
    expect(first.next.startsWith('fareway://google?code=')).toBe(true);
    // The secret of the Google client goes to Google only.
    expect(first.asked.toString()).not.toContain('hush');
    expect(sent[0].get('client_secret')).toBe('hush');

    const session = (await google.finish(first.code!, first.secret)) as Session;
    expect(session.user).toMatchObject({ name: 'Asha Verma', email: 'asha@gmail.com' });
    expect(await accounts.getUser(session.token)).toEqual(session.user);

    const again = await signIn();
    expect(again.user).toEqual(session.user);
    expect(again.token).not.toBe(session.token);
    expect(await accounts.getUser(again.token)).toEqual(session.user);
  });

  it('gives a session once, and only to the app that started', async () => {
    const { google, visit } = await setUp();
    const { code, secret } = await visit();
    expect(await google.finish(code!, secret)).not.toBeNull();
    expect(await google.finish(code!, secret)).toBeNull();

    const stolen = await visit();
    expect(await google.finish(stolen.code!, 'another secret')).toBeNull();
    expect(await google.finish(stolen.code!, secret)).toBeNull();
    // A thief who tries does not get in the way of the person.
    expect(await google.finish(stolen.code!, stolen.secret)).not.toBeNull();
  });

  it('gives one session when the same code comes twice at once', async () => {
    const { google, visit } = await setUp();
    const { code, secret } = await visit();
    const both = await Promise.all([google.finish(code!, secret), google.finish(code!, secret)]);
    expect(both.filter(Boolean)).toHaveLength(1);
  });

  it('shows nothing about the person or the visit in the addresses', async () => {
    const { asked, code } = await (await setUp()).visit();
    for (const text of [asked.get('state')!, code!]) {
      const bytes = Buffer.from(text, 'base64url').toString('latin1');
      expect(bytes).not.toMatch(/asha|gmail|nonce|verifier|fareway/i);
    }
  });

  it('refuses a changed code, and a state in place of a code', async () => {
    const { google, visit } = await setUp();
    const { code, state, secret } = await visit();
    const changed = (code![20] === 'A' ? 'B' : 'A') + code!.slice(21);
    expect(await google.finish(code!.slice(0, 20) + changed, secret)).toBeNull();
    expect(await google.finish(state, secret)).toBeNull();
    expect(await google.finish('', secret)).toBeNull();
    expect(await google.callback(ORIGIN, new URLSearchParams({ state: code!, code: 'x' }))).toBe(
      `${ORIGIN}/google?error=failed`,
    );
  });

  it('refuses an old code, an old visit and a state that we did not make', async () => {
    const { google, visit, clock } = await setUp();
    const { code, secret } = await visit();
    clock.time += 3 * 60_000;
    expect(await google.finish(code!, secret)).toBeNull();

    const params = (value: string) => new URLSearchParams({ state: value, code: 'x' });
    expect(await google.callback(ORIGIN, params('made-up'))).toBe(`${ORIGIN}/google?error=failed`);

    const late = new URL((await google.begin(ORIGIN, APP)).url).searchParams.get('state')!;
    clock.time += 61 * 60_000;
    expect(await google.callback(ORIGIN, params(late))).toBe(`${ORIGIN}/google?error=failed`);
  });

  it('says so when the person cancels', async () => {
    const { google } = await setUp();
    const state = new URL((await google.begin(ORIGIN, APP)).url).searchParams.get('state')!;
    const params = new URLSearchParams({ state, error: 'access_denied' });
    expect(await google.callback(ORIGIN, params)).toBe('fareway://google?error=cancelled');
  });

  it.each([
    ['another app', { ...ASHA, aud: 'other-client' }],
    ['another issuer', { ...ASHA, iss: 'https://evil.example' }],
    ['an old token', { ...ASHA, exp: 1 }],
    ['another visit', { ...ASHA, nonce: 'other' }],
    ['an unchecked email', { ...ASHA, email_verified: false }],
    ['no id', { ...ASHA, sub: '' }],
  ])('refuses a reply for %s', async (_, claims) => {
    const { error, code } = await (await setUp(claims)).visit();
    expect({ error, code }).toEqual({ error: 'failed', code: null });
  });

  it('fails calmly when Google refuses the code', async () => {
    expect((await (await setUp(ASHA, 401)).visit()).error).toBe('failed');
  });
});

describe('an email that already has a password account', () => {
  const form = { name: 'Someone', email: ASHA.email, password: 'mountain-road' };

  it('goes to the owner of the mailbox, and locks out whoever made the password', async () => {
    const { accounts, signIn } = await setUp();
    const old = await accounts.signUp(form);
    const session = await signIn();

    expect(session.user.id).toBe(old?.user.id);
    expect(await accounts.getUser(old!.token)).toBeNull();
    expect(await accounts.getUser(session.token)).toEqual(session.user);
    expect(await accounts.signIn(form)).toBe('use-google');
  });

  it('is left alone when Google does not run the mailbox', async () => {
    const email = 'asha@company.example';
    const { accounts, signIn } = await setUp({ ...ASHA, email });
    const old = await accounts.signUp({ ...form, email });
    expect(await signIn()).toBe('password');
    expect(await accounts.getUser(old!.token)).toEqual(old!.user);
    expect(await accounts.signIn({ ...form, email })).toMatchObject({ user: { email } });
  });

  it('is handed over for a Google Workspace address', async () => {
    const email = 'asha@company.example';
    const { accounts, signIn } = await setUp({ ...ASHA, email, hd: 'company.example' });
    const old = await accounts.signUp({ ...form, email });
    expect((await signIn()).user).toEqual(old!.user);
  });

  it('stays with the first Google account that used it', async () => {
    const { accounts } = await setUp();
    const profile = { googleId: 'g-1', email: ASHA.email, name: 'Asha', ownsEmail: true };
    const first = (await accounts.signInWithGoogle(profile, 'code-1')) as Session;
    const other = { ...profile, googleId: 'g-2' };
    expect(await accounts.signInWithGoogle(other, 'code-2')).toBe('password');
    expect(await accounts.getUser(first.token)).toEqual(first.user);
  });
});

describe('addresses', () => {
  it('sends the code to our own app only', () => {
    expect(isOurApp(`${ORIGIN}/google`, ORIGIN, false)).toBe(true);
    expect(isOurApp('fareway://google', ORIGIN, false)).toBe(true);
    expect(isOurApp('fareway:///google', ORIGIN, false)).toBe(true);
    for (const bad of [
      '',
      'https://evil.example/google',
      `${ORIGIN}.evil.example/google`,
      `${ORIGIN}/google/../x`,
      'fareway://google.evil',
      'fareway://google?x=1',
      'javascript:alert(1)//google',
    ]) {
      expect(isOurApp(bad, ORIGIN, true)).toBe(false);
    }
  });

  it('allows Expo Go in development only', () => {
    const expoGo = 'exp://192.168.1.5:8081/--/google';
    expect(isOurApp(expoGo, ORIGIN, true)).toBe(true);
    expect(isOurApp(expoGo, ORIGIN, false)).toBe(false);
  });

  it('knows which addresses Google accepts', () => {
    expect(isAllowedByGoogle('https://fareway.example')).toBe(true);
    expect(isAllowedByGoogle('http://localhost:8081')).toBe(true);
    expect(isAllowedByGoogle('http://192.168.1.5:8081')).toBe(false);
  });
});
