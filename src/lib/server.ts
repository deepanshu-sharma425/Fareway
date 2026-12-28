import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Accounts, the AI search and saved trips need the server. The web app always has one, and so does
 * the phone app in development. An installed phone app has one when app.json names its address.
 */
const address = Constants.expoConfig?.extra?.router?.origin as string | undefined;
export const hasServer = Platform.OS === 'web' || __DEV__ || Boolean(address);

/** Where others open a link to this app. */
export const siteAddress = () =>
  Platform.OS === 'web' ? window.location.origin : (address ?? 'https://fareway.expo.app');
