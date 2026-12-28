import type { FormErrors } from './account';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: FormErrors = {},
  ) {
    super(message);
  }
}

/** What to tell the person. */
export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Try again.';

export interface ApiOptions {
  body?: object;
  /** POST when there is a body, and GET when there is none. */
  method?: 'GET' | 'POST' | 'DELETE';
  headers?: Record<string, string>;
}

/** The server gives up on the AI after 14 seconds. Android alone would wait for ever. */
const GIVE_UP_MS = 20_000;

/** Calls an API route of this app. Without a connection the status is 0. */
export async function api<T>(
  path: string,
  {
    body,
    token,
    headers,
    method = body ? 'POST' : 'GET',
  }: ApiOptions & { token?: string | null } = {},
): Promise<T> {
  let response: Response;
  let data: (T & { message?: string; errors?: FormErrors }) | null;
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GIVE_UP_MS);
  try {
    response = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body && JSON.stringify(body),
      signal: giveUp.signal,
    });
    data = await response.json().catch(() => null);
  } catch {
    throw new ApiError(0, 'No connection. Check your internet and try again.');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok || !data) {
    throw new ApiError(
      response.status,
      data?.message ?? 'Something went wrong. Try again.',
      data?.errors,
    );
  }
  return data;
}
