import { createBalancer } from '../balancer';
import type { Model } from '../balancer';

const MODELS: Model[] = [
  { id: 'a', effort: 'low' },
  { id: 'b', effort: 'low' },
  { id: 'c', effort: 'none' },
];
const QUESTION = {
  system: 's',
  user: 'u',
  schemaName: 'n',
  schema: {},
  parse: (answer: unknown) => (answer as { ok?: string } | null)?.ok ?? null,
};

type Reply = { status: number; content?: string; retryAfter?: string } | 'offline';

/** A stand-in for Groq. `reply` decides the answer for each key and model. */
function setUp(keys: string[], reply: (key: string, model: string) => Reply) {
  const calls: { key: string; model: string }[] = [];
  const clock = { time: 1_000_000 };
  const fetchFn = (async (_url: string, init: RequestInit) => {
    const key = (init.headers as Record<string, string>).Authorization.replace('Bearer ', '');
    const { model } = JSON.parse(init.body as string) as { model: string };
    calls.push({ key, model });
    const answer = reply(key, model);
    if (answer === 'offline') throw new TypeError('fetch failed');
    return new Response(
      JSON.stringify({ choices: [{ message: { content: answer.content ?? '{"ok":"yes"}' } }] }),
      {
        status: answer.status,
        headers: answer.retryAfter ? { 'retry-after': answer.retryAfter } : {},
      },
    );
  }) as typeof fetch;
  const balancer = createBalancer({ keys, models: MODELS, fetchFn, now: () => clock.time });
  return { balancer, calls, clock };
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('createBalancer', () => {
  it('shares requests equally between models and keys', async () => {
    const { balancer, calls } = setUp(['k1', 'k2', 'k3'], () => ({ status: 200 }));
    for (let i = 0; i < 9; i++) await balancer.ask(QUESTION);

    const pairs = new Set(calls.map(({ key, model }) => `${key}-${model}`));
    expect(pairs.size).toBe(9);
    for (const { id } of MODELS) expect(calls.filter(({ model }) => model === id)).toHaveLength(3);
    calls.slice(1).forEach((call, index) => {
      expect(call.model).not.toBe(calls[index].model);
      expect(call.key).not.toBe(calls[index].key);
    });
  });

  it('tries another model when one is at its limit, and leaves it alone until it is ready', async () => {
    const { balancer, calls, clock } = setUp(['k1'], (_, model) =>
      model === 'a' ? { status: 429, retryAfter: '30' } : { status: 200 },
    );
    expect(await balancer.ask(QUESTION)).toEqual({ value: 'yes', model: 'b' });

    for (let i = 0; i < 4; i++) await balancer.ask(QUESTION);
    expect(calls.filter(({ model }) => model === 'a')).toHaveLength(1);

    clock.time += 31_000;
    await balancer.ask(QUESTION);
    expect(calls.filter(({ model }) => model === 'a')).toHaveLength(2);
  });

  it('tries every model before it goes back to one with another key', async () => {
    const { balancer, calls } = setUp(['k1', 'k2', 'k3'], () => ({ status: 429 }));
    expect(await balancer.ask(QUESTION)).toBeNull();
    expect(new Set(calls.slice(0, 3).map(({ model }) => model)).size).toBe(3);
  });

  it('stops using a key that does not work', async () => {
    const { balancer, calls } = setUp(['bad', 'good'], (key) => ({
      status: key === 'bad' ? 401 : 200,
    }));
    for (let i = 0; i < 6; i++) expect(await balancer.ask(QUESTION)).not.toBeNull();
    expect(calls.filter(({ key }) => key === 'bad')).toHaveLength(1);
  });

  it('asks another model after an answer that makes no sense or is not JSON', async () => {
    const contents: Record<string, string> = { a: '{"no":1}', b: 'oops', c: '{"ok":"fine"}' };
    const { balancer } = setUp(['k1'], (_, model) => ({ status: 200, content: contents[model] }));
    expect(await balancer.ask(QUESTION)).toEqual({ value: 'fine', model: 'c' });
  });

  it('stops after a few seconds, because a person is waiting', async () => {
    const { balancer, calls, clock } = setUp(['k1', 'k2'], () => {
      clock.time += 5000;
      return 'offline';
    });
    expect(await balancer.ask(QUESTION)).toBeNull();
    expect(calls).toHaveLength(2);
  });

  it('gives up without an error when nothing works', async () => {
    expect(await setUp(['k1'], () => 'offline').balancer.ask(QUESTION)).toBeNull();
    expect(await setUp([], () => ({ status: 200 })).balancer.ask(QUESTION)).toBeNull();
  });
});
