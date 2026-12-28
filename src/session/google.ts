import { createURL } from 'expo-linking';
import { mayInitWithUrlAsync, openAuthSessionAsync } from 'expo-web-browser';
import { Platform } from 'react-native';

/** fareway://google in the real app, and an exp:// address in Expo Go. */
export const getReturnTo = () => createURL('/google');

/** Android starts the browser and connects to Google, so the page shows sooner after a tap. */
export function warmUpGoogle() {
  if (Platform.OS !== 'android') return;
  mayInitWithUrlAsync('https://accounts.google.com').catch(() => {
    // Not every browser can do this. Then it starts with the tap.
  });
}

/** Opens Google on top of the app. Returns the address it came back to, or null if it was closed. */
export async function openGoogle(url: string): Promise<string | null> {
  const result = await openAuthSessionAsync(url, getReturnTo());
  return result.type === 'success' ? result.url : null;
}
