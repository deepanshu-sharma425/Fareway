import * as Location from 'expo-location';

import type { Spot } from '@/engine/geo';

import { api } from './api';
import { hasServer } from './server';

const HOUR_MS = 60 * 60 * 1000;
const GIVE_UP_MS = 15_000;

/**
 * Asks the phone or the browser once where it is. A rough position is enough to find the city, and
 * it never leaves the device.
 */
export async function locate(): Promise<Spot | 'denied' | 'failed'> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return 'denied';
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: HOUR_MS, requiredAccuracy: 20_000 })) ??
      (await findNow());
    if (!position) return 'failed';
    return { lat: position.coords.latitude, lon: position.coords.longitude };
  } catch {
    // Location is switched off, or the device can't tell.
    return 'failed';
  }
}

/**
 * Where the internet connection seems to be. For phones without Google Play services, and computers
 * that can't tell. It can be a few hundred kilometres off, so the app says that it may be wrong.
 */
export async function locateRoughly(): Promise<Spot | null> {
  if (!hasServer) return null;
  return api<{ spot: Spot | null }>('/api/near').then(
    ({ spot }) => spot,
    () => null,
  );
}

async function findNow() {
  // On Android this offers to switch location on. The time starts after the person has answered.
  await Location.enableNetworkProviderAsync();
  return Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }),
    new Promise<null>((done) => setTimeout(done, GIVE_UP_MS, null)),
  ]);
}
