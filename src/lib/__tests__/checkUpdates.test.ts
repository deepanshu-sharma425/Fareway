import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { checkUpdates } from '../checkUpdates';
import { findNewApp } from '../newApp';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  runtimeVersion: '2.3.0',
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
}));
jest.mock('../newApp', () => ({ findNewApp: jest.fn() }));
const original = Platform.OS;
beforeEach(() => {
  Platform.OS = 'android';
  jest.resetAllMocks();
  jest.mocked(findNewApp).mockResolvedValue(null);
  (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isAvailable: false });
});
afterEach(() => {
  Platform.OS = original;
});
it('prefers a newer Android file even after Later', async () => {
  const apk = { version: '2.4.0', file: 'https://github.com/example/app.apk' };
  jest.mocked(findNewApp).mockResolvedValue(apk);
  expect(await checkUpdates(false)).toEqual(apk);
  expect(findNewApp).toHaveBeenCalledWith('2.3.0', expect.any(Number), true);
  expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
});
it('shows a pending restart without downloading twice', async () => {
  expect(await checkUpdates(true)).toBe('restart');
  expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
});
it('requires both sources to finish before showing current', async () => {
  expect(await checkUpdates(false)).toBe('current');
  jest.mocked(findNewApp).mockRejectedValue(new Error('offline'));
  expect(await checkUpdates(false)).toBe('failed');
});
it('downloads an available OTA even when GitHub is down', async () => {
  jest.mocked(findNewApp).mockRejectedValue(new Error('offline'));
  (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isAvailable: true });
  (Updates.fetchUpdateAsync as jest.Mock).mockResolvedValue({ isNew: true });
  expect(await checkUpdates(false)).toBe('restart');
  (Updates.fetchUpdateAsync as jest.Mock).mockRejectedValue(new Error('offline'));
  expect(await checkUpdates(false)).toBe('failed');
});
it('accepts a rollback and handles a failed check', async () => {
  (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isRollBackToEmbedded: true });
  (Updates.fetchUpdateAsync as jest.Mock).mockResolvedValue({ isRollBackToEmbedded: true });
  expect(await checkUpdates(false)).toBe('restart');
  (Updates.checkForUpdateAsync as jest.Mock).mockRejectedValue(new Error('offline'));
  expect(await checkUpdates(false)).toBe('failed');
});
