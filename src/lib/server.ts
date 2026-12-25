import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Accounts, the AI search and saved trips need the server. The web app always has one, and so does
 * the phone app in development. An installed phone app has one when app.json names its address.
 */
export const hasServer =
  Platform.OS === 'web' || __DEV__ || Boolean(Constants.expoConfig?.extra?.router?.origin);
