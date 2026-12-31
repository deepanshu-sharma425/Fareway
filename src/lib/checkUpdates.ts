import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { findNewApp } from './newApp';
import type { NewApp } from './newApp';

export type UpdateResult = 'current' | 'restart' | 'unavailable' | 'failed' | NewApp;

/** A manual check ignores the reminder delay and still tries Expo if GitHub is down. */
export async function checkUpdates(pending: boolean): Promise<UpdateResult> {
  if (!Updates.isEnabled) return 'unavailable';
  let incomplete = false;
  if (Platform.OS === 'android' && Updates.runtimeVersion) {
    try {
      const apk = await findNewApp(Updates.runtimeVersion, Date.now(), true);
      if (apk) return apk;
    } catch {
      incomplete = true;
    }
  }
  if (pending) return 'restart';
  try {
    const result = await Updates.checkForUpdateAsync();
    if (result.isAvailable || result.isRollBackToEmbedded) {
      const download = await Updates.fetchUpdateAsync();
      if (download.isNew || download.isRollBackToEmbedded) return 'restart';
      return 'failed';
    }
    return incomplete ? 'failed' : 'current';
  } catch {
    return 'failed';
  }
}
