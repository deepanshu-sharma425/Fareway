import * as Notifications from 'expo-notifications';

import type { SavedTrip } from '@/lib/savedTrip';

import {
  dropAllReminders,
  dropReminder,
  keepReminders,
  loadReminders,
  setReminder,
} from '../phone';

/** A phone that keeps its messages in a list. */
jest.mock('expo-notifications', () => {
  const messages = new Map<string, object>();
  return {
    messages,
    AndroidImportance: { DEFAULT: 5 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
    getAllScheduledNotificationsAsync: async () => [...messages.values()],
    scheduleNotificationAsync: async (message: { identifier: string }) =>
      messages.set(message.identifier, message),
    cancelScheduledNotificationAsync: async (id: string) => messages.delete(id),
  };
});
const { messages } = Notifications as unknown as { messages: Map<string, object> };

const trip = (id: string): SavedTrip => ({
  id,
  from: 'delhi',
  to: 'goa',
  month: 3,
  travellers: 2,
  route: 'x~y',
});

beforeEach(() => {
  messages.clear();
  jest.useFakeTimers({ now: new Date(2027, 0, 1, 12) });
});
afterEach(() => jest.useRealTimers());

test('keeps the day of each trip, and a new day takes the place of the old one', async () => {
  expect(await setReminder(trip('a'), '2027-03-15')).toBe('set');
  expect(await setReminder(trip('b'), '2027-01-20')).toBe('set');
  expect(await loadReminders()).toEqual({ a: '2027-03-15', b: '2027-01-20' });
  expect(messages.size).toBe(3);

  // This one is too close for the message to book, so that one has to go.
  await setReminder(trip('a'), '2027-01-10');
  expect(await loadReminders()).toEqual({ a: '2027-01-10', b: '2027-01-20' });
  expect(messages.size).toBe(2);
});

test('changes nothing when the day is too close or the person says no', async () => {
  await setReminder(trip('a'), '2027-03-15');
  expect(await setReminder(trip('a'), '2027-01-02')).toBe('late');
  jest
    .mocked(Notifications.requestPermissionsAsync)
    .mockResolvedValueOnce({ granted: false } as Notifications.NotificationPermissionsStatus);
  expect(await setReminder(trip('a'), '2027-05-01')).toBe('denied');
  expect(await loadReminders()).toEqual({ a: '2027-03-15' });
});

test('drops the reminders of removed trips, and leaves other messages alone', async () => {
  messages.set('other', { identifier: 'other', content: {} });
  for (const id of ['a', 'b', 'c']) await setReminder(trip(id), '2027-03-15');
  await dropReminder('a');
  expect(Object.keys(await loadReminders())).toEqual(['b', 'c']);
  await keepReminders(['c', 'd']);
  expect(Object.keys(await loadReminders())).toEqual(['c']);
  await dropAllReminders();
  expect([...messages.keys()]).toEqual(['other']);
});
