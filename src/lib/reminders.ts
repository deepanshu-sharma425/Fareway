import { findCity, getNetwork } from '@/data/network';
import { findPlace } from '@/engine/searchTrip';
import { t } from '@/i18n';

import { addDays, longDayText } from './dates';
import type { Day } from './dates';
import type { SavedTrip } from './savedTrip';

/** Early enough for good prices and free seats. */
const BOOK_DAYS = 30;
/** In the morning, where the person is. */
const HOUR = 10;

export interface Reminder {
  id: string;
  day: Day;
  at: Date;
  title: string;
  body: string;
}

const ID = /^trip:(.+):(?:book|go)$/;

/** The saved trip that a message on the phone belongs to. null when it is no reminder of ours. */
export const tripOf = (reminderId: string): string | null => ID.exec(reminderId)?.[1] ?? null;

function morningOf(day: Day): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, HOUR);
}

/** One message to book, and one the day before the trip. Those that would be too late are left out. */
export function remindersFor(trip: SavedTrip, start: Day, now = new Date()): Reminder[] {
  const { id, from, to } = trip;
  const names = {
    from: t(findCity(from)?.name ?? from),
    to: t(findPlace(getNetwork(from), to).name),
  };
  const messages = [
    {
      id: `trip:${id}:book`,
      day: addDays(start, -BOOK_DAYS),
      title: t('Time to book your trip to {to}', names),
      body: t('You start on {day}. Check the prices and book your tickets.', {
        day: longDayText(start),
      }),
    },
    {
      id: `trip:${id}:go`,
      day: addDays(start, -1),
      title: t('Tomorrow you go to {to}', names),
      body: t('From {from} to {to}. Keep your tickets and your ID ready.', names),
    },
  ];
  return messages
    .map((message) => ({ ...message, at: morningOf(message.day) }))
    .filter(({ at }) => at > now);
}
