/** Secure Store has no web version. Private windows can block localStorage, so failures are fine. */

export async function load(key: string): Promise<string | null> {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function save(key: string, value: string | null): Promise<void> {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // The person stays signed in until the page closes.
  }
}
