/** @jest-environment node */
import { createAccounts } from '../accounts';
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
    db,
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
  return { accounts, google, visit, sent, clock };
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('sign in with Google', () => {
  it('makes an account the first time, and finds it the next time', async () => {
    const { google, visit, sent, accounts } = await setUp();
    const first = await visit();
    expect(first.asked.get('redirect_uri')).toBe(`${ORIGIN}/api/auth/google/callback`);
    expect(first.next.startsWith('fareway://google?code=')).toBe(true);
    // The secret of the Google client goes to Google only.
    expect(first.asked.toString()).not.toContain('hush');
    expect(sent[0].get('client_secret')).toBe('hush');

    const session = await google.finish(first.code!, first.secret);
    expect(session?.user).toMatchObject({ name: 'Asha Verma', email: 'asha@gmail.com' });
    expect(await accounts.getUser(session!.token)).toEqual(session?.user);

    const second = await visit();
    expect((await google.finish(second.code!, second.secret))?.user.id).toBe(session?.user.id);
  });

  it('gives a session once, and only to the app that started', async () => {
    const { google, visit } = await setUp();
    const { code, secret } = await visit();
    expect(await google.finish(code!, secret)).not.toBeNull();
    expect(await google.finish(code!, secret)).toBeNull();

    const stolen = await visit();
    expect(await google.finish(stolen.code!, 'another secret')).toBeNull();
    expect(await google.finish(stolen.code!, stolen.secret)).toBeNull();
  });

  it('refuses an old code, an old visit and a state that we did not make', async () => {
    const { google, visit, clock } = await setUp();
    const { code, secret, state } = await visit();
    clock.time += 3 * 60_000;
    expect(await google.finish(code!, secret)).toBeNull();

    const params = (value: string) => new URLSearchParams({ state: value, code: 'x' });
    expect(await google.callback(ORIGIN, params(state))).toBe(`${ORIGIN}/google?error=failed`);
    expect(await google.callback(ORIGIN, params('made-up'))).toBe(`${ORIGIN}/google?error=failed`);

    const late = new URL((await google.begin(ORIGIN, APP)).url).searchParams.get('state')!;
    clock.time += 11 * 60_000;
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
    const { accounts, google, visit } = await setUp();
    const old = await accounts.signUp(form);
    const { code, secret } = await visit();
    const session = await google.finish(code!, secret);

    expect(session?.user.id).toBe(old?.user.id);
    expect(await accounts.getUser(old!.token)).toBeNull();
    expect(await accounts.signIn(form)).toBe('use-google');
  });

  it('is left alone when Google does not run the mailbox', async () => {
    const email = 'asha@company.example';
    const { accounts, visit } = await setUp({ ...ASHA, email });
    await accounts.signUp({ ...form, email });
    expect((await visit()).error).toBe('password');
    expect(await accounts.signIn({ ...form, email })).toMatchObject({ user: { email } });
  });

  it('is handed over for a Google Workspace address', async () => {
    const email = 'asha@company.example';
    const { accounts, visit } = await setUp({ ...ASHA, email, hd: 'company.example' });
    await accounts.signUp({ ...form, email });
    expect((await visit()).code).not.toBeNull();
  });

  it('stays with the first Google account that used it', async () => {
    const { accounts } = await setUp();
    const profile = { googleId: 'g-1', email: ASHA.email, name: 'Asha', ownsEmail: true };
    expect(await accounts.findOrAddGoogleUser(profile)).not.toBeNull();
    expect(await accounts.findOrAddGoogleUser({ ...profile, googleId: 'g-2' })).toBeNull();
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
