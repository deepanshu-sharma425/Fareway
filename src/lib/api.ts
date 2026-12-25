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

export interface ApiOptions {
  body?: object;
  /** POST when there is a body, and GET when there is none. */
  method?: 'GET' | 'POST' | 'DELETE';
}

/** Calls an API route of this app. Without a connection the status is 0. */
export async function api<T>(
  path: string,
  { body, token, method = body ? 'POST' : 'GET' }: ApiOptions & { token?: string | null } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No connection. Check your internet and try again.');
  }
  const data = (await response.json().catch(() => null)) as
    (T & { message?: string; errors?: FormErrors }) | null;
  if (!response.ok || !data) {
    throw new ApiError(
      response.status,
      data?.message ?? 'Something went wrong. Try again.',
      data?.errors,
    );
  }
  return data;
}
