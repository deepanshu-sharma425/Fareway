/**
 * Shares AI requests between several Groq models and keys.
 *
 * Groq counts its limits per organization and per model, not per key. Three keys from one account
 * share one limit, but three models have three separate limits. So a retry always goes to another
 * model first, and the keys are the backup for a key that stops working.
 */

export interface Model {
  id: string;
  /** The lowest reasoning level that the model accepts. Reading a sentence needs no more. */
  effort: 'none' | 'low';
}

export const MODELS: readonly Model[] = [
  { id: 'openai/gpt-oss-120b', effort: 'low' },
  { id: 'qwen/qwen3.8-27b', effort: 'none' },
  { id: 'openai/gpt-oss-20b', effort: 'low' },
];

const URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_TRIES = 5;
const TIMEOUT_MS = 5000;
/** After this long no other model gets a try, because a person is waiting. */
const GIVE_UP_MS = 9000;
const REST_MS = { limit: 60_000, badKey: 60 * 60_000, serverError: 30_000 };

/** One key used with one model. */
interface Slot {
  key: string;
  model: Model;
  restUntil: number;
  /** Counts up with every request, so the lowest number is the slot that waited longest. */
  lastUsed: number;
}

export interface Question<T> {
  system: string;
  user: string;
  schemaName: string;
  schema: object;
  /** Returns null when the answer makes no sense. Then another model gets a try. */
  parse: (answer: unknown) => T | null;
}

export interface Balancer {
  /** null when no model could answer. */
  ask: <T>(question: Question<T>) => Promise<{ value: T; model: string } | null>;
}

interface Options {
  keys: readonly string[];
  models?: readonly Model[];
  fetchFn?: typeof fetch;
  now?: () => number;
}

export function createBalancer(options: Options): Balancer {
  const { keys, models = MODELS, fetchFn = fetch, now = Date.now } = options;
  let requests = 0;

  // Listed diagonally (key 1 + model 1, key 2 + model 2, ...), so that two requests in a row use
  // a different model and a different key.
  const slots: Slot[] = models.flatMap((_, shift) =>
    keys.map((key, index) => ({
      key,
      model: models[(index + shift) % models.length],
      restUntil: 0,
      lastUsed: 0,
    })),
  );

  function pick(tried: readonly Slot[]): Slot | undefined {
    const timesTried = (slot: Slot) => tried.filter(({ model }) => model === slot.model).length;
    return slots
      .filter((slot) => slot.restUntil <= now() && !tried.includes(slot))
      .sort((a, b) => timesTried(a) - timesTried(b) || a.lastUsed - b.lastUsed)[0];
  }

  /** Decides how long to leave a slot alone after a failed request. */
  function rest(slot: Slot, status: number, retryAfter: string | null) {
    if (status === 401 || status === 403) {
      for (const other of slots) {
        if (other.key === slot.key) other.restUntil = now() + REST_MS.badKey;
      }
    } else if (status === 429) {
      const seconds = Number(retryAfter);
      slot.restUntil = now() + (seconds > 0 ? seconds * 1000 : REST_MS.limit);
    } else if (status >= 500) {
      slot.restUntil = now() + REST_MS.serverError;
    }
  }

  async function send<T>(slot: Slot, question: Question<T>): Promise<T | null> {
    const { system, user, schemaName, schema, parse } = question;
    const response = await fetchFn(URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${slot.key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model: slot.model.id,
        reasoning_effort: slot.model.effort,
        temperature: 0,
        max_completion_tokens: 600,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: schemaName, strict: true, schema },
        },
      }),
    });
    if (!response.ok) {
      rest(slot, response.status, response.headers.get('retry-after'));
      console.warn(`AI: ${slot.model.id} answered with status ${response.status}`);
      return null;
    }
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return parse(JSON.parse(body.choices?.[0]?.message?.content ?? 'null'));
  }

  return {
    async ask(question) {
      const tried: Slot[] = [];
      const start = now();
      while (tried.length < MAX_TRIES && now() - start < GIVE_UP_MS) {
        const slot = pick(tried);
        if (!slot) return null;
        tried.push(slot);
        slot.lastUsed = ++requests;
        try {
          const value = await send(slot, question);
          if (value !== null) return { value, model: slot.model.id };
        } catch (error) {
          // No connection, no answer in time, or text that is not JSON.
          if (!(error instanceof SyntaxError)) slot.restUntil = now() + REST_MS.serverError;
          console.warn(`AI: ${slot.model.id} failed`, error instanceof Error ? error.name : '');
        }
      }
      return null;
    },
  };
}
