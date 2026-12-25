const store = globalThis as unknown as Record<string, unknown>;

/**
 * Creates something once per server process. The dev server loads route files again after every
 * edit, and a plain module variable would lose its state each time.
 */
export function keep<T>(name: string, create: () => T): T {
  const key = `fareway:${name}`;
  store[key] ??= create();
  return store[key] as T;
}
