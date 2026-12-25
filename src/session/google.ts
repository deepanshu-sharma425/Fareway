import { createURL } from 'expo-linking';
import { openAuthSessionAsync } from 'expo-web-browser';

/** fareway://google in the real app, and an exp:// address in Expo Go. */
export const getReturnTo = () => createURL('/google');

/** Opens Google on top of the app. Returns the address it came back to, or null if it was closed. */
export async function openGoogle(url: string): Promise<string | null> {
  const result = await openAuthSessionAsync(url, getReturnTo());
  return result.type === 'success' ? result.url : null;
}
