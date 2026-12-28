import { api } from '../api';

const answer = (status: number, body: string) => new Response(body, { status });

describe('api', () => {
  const realFetch = global.fetch;
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    global.fetch = realFetch;
  });

  it('gives back the answer and stops the clock', async () => {
    global.fetch = async () => answer(200, '{"spot":"Pune"}');
    await expect(api('/api/near')).resolves.toEqual({ spot: 'Pune' });
    expect(jest.getTimerCount()).toBe(0);
  });

  it('passes on what the server says', async () => {
    global.fetch = async () => answer(401, '{"message":"Wrong password."}');
    await expect(api('/api/near')).rejects.toMatchObject({
      status: 401,
      message: 'Wrong password.',
    });
  });

  it('has a message for an answer that is not JSON', async () => {
    global.fetch = async () => answer(429, 'Too many requests');
    await expect(api('/api/near')).rejects.toMatchObject({
      status: 429,
      message: 'Something went wrong. Try again.',
    });
  });

  it('gives up on a connection that never answers', async () => {
    global.fetch = (_, options) =>
      new Promise((_done, fail) => {
        options?.signal?.addEventListener('abort', () => fail(new Error('aborted')));
      });
    const waiting = expect(api('/api/near')).rejects.toMatchObject({
      status: 0,
      message: 'No connection. Check your internet and try again.',
    });
    await jest.advanceTimersByTimeAsync(20_000);
    await waiting;
  });
});
