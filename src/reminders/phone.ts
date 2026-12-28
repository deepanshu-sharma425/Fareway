import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { t } from '@/i18n';
import type { Day } from '@/lib/dates';
import { remindersFor, tripOf } from '@/lib/reminders';
import type { SavedTrip } from '@/lib/savedTrip';

/** The phone keeps the reminders itself, so they need no server and work without a connection. */
export const canRemind = true;

const CHANNEL = 'trips';

// A reminder also shows while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** The day on which each trip starts, for the trips with a reminder. */
export async function loadReminders(): Promise<Record<string, Day>> {
  const starts: Record<string, Day> = {};
  for (const { identifier, content } of await Notifications.getAllScheduledNotificationsAsync()) {
    const trip = tripOf(identifier);
    if (trip && typeof content.data?.start === 'string') starts[trip] = content.data.start;
  }
  return starts;
}

async function dropWhere(isGone: (trip: string) => boolean) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const { identifier } of all) {
    const trip = tripOf(identifier);
    if (trip && isGone(trip)) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
}

export const dropReminder = (tripId: string) => dropWhere((trip) => trip === tripId);
export const dropAllReminders = () => dropWhere(() => true);
/** Drops the reminders of trips that someone removed on another device. */
export const keepReminders = (tripIds: readonly string[]) =>
  dropWhere((trip) => !tripIds.includes(trip));

/** 'late' when the trip starts so soon that no message can come before it. */
export async function setReminder(trip: SavedTrip, start: Day): Promise<'set' | 'late' | 'denied'> {
  const reminders = remindersFor(trip, start);
  if (reminders.length === 0) return 'late';
  // Android asks the person only when there is a channel.
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: t('Trip reminders'),
    importance: AndroidImportance.DEFAULT,
  });
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return 'denied';

  await dropReminder(trip.id);
  const { from, to, month, travellers, route } = trip;
  for (const { id, title, body, at } of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title,
        body,
        data: { start, page: { from, to, month, travellers, id: route } },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL,
      },
    });
  }
  return 'set';
}

/** A tap on a reminder opens the route, also when the app was closed. */
export function useOpenedReminder() {
  useEffect(() => {
    const open = ({ notification }: Notifications.NotificationResponse) => {
      const { identifier, content } = notification.request;
      if (!tripOf(identifier)) return;
      Notifications.clearLastNotificationResponse();
      const page = content.data?.page as Record<string, string | number> | undefined;
      if (page) router.push({ pathname: '/route', params: page });
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last);
    const listener = Notifications.addNotificationResponseReceivedListener(open);
    return () => listener.remove();
  }, []);
}
