import { HOLIDAYS } from '@/data/holidays';
import type { BudgetTrip } from '@/engine/budget';
import { timesOf } from '@/engine/dayPlan';
import { waitingBefore } from '@/engine/totals';
import type { Leg, Month, Weekday } from '@/engine/types';
import { t } from '@/i18n';

import { MONTH_NAMES } from './trip';

/** Days without a time, as "2027-01-15". They are read in UTC, so no time zone can move them. */
export type Day = string;

const DAY_MS = 24 * 60 * 60 * 1000;
const toDate = (day: Day) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date): Day => date.toISOString().slice(0, 10);
const two = (value: number) => String(value).padStart(2, '0');

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const weekdayOf = (day: Day) => toDate(day).getUTCDay() as Weekday;
export const monthOf = (day: Day) => (toDate(day).getUTCMonth() + 1) as Month;
export const dateOf = (day: Day) => toDate(day).getUTCDate();
export const addDays = (day: Day, count: number) =>
  toDay(new Date(toDate(day).getTime() + count * DAY_MS));

/** How many days the second day is after the first one. */
export const daysBetween = (first: Day, last: Day) =>
  Math.round((toDate(last).getTime() - toDate(first).getTime()) / DAY_MS);

/** Today where the person is. */
export function today(now = new Date()): Day {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The first day of the month when it comes next. The rest of this month still counts. */
export function nextFirst(month: Month, now = today()): Day {
  const year = Number(now.slice(0, 4));
  return `${month >= monthOf(now) ? year : year + 1}-${two(month)}-01`;
}

/** The first day of the month that is this many months away. */
export function moveMonth(first: Day, count: number): Day {
  const months = Number(first.slice(0, 4)) * 12 + monthOf(first) - 1 + count;
  return `${Math.floor(months / 12)}-${two((months % 12) + 1)}-01`;
}

/** Every day of the month that starts on this day. */
export const daysOf = (first: Day): Day[] =>
  Array.from({ length: 31 }, (_, index) => addDays(first, index)).filter(
    (day) => monthOf(day) === monthOf(first),
  );

/** A day from a web address. null when it is no real day, is over, or is too far away to plan. */
export function readDay(value: unknown, now = today()): Day | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = toDate(value);
  if (Number.isNaN(date.getTime()) || toDay(date) !== value) return null;
  return value > now && value < addDays(now, 366) ? value : null;
}

/** Holidays from the first day to the last one, and those that make a long weekend next to it. */
export const holidaysIn = (first: Day, last: Day) =>
  HOLIDAYS.filter(({ date }) => date >= first && date <= last);

/** We only know the holidays of the years on the list. */
export const knowsHolidays = (day: Day) => day <= HOLIDAYS.at(-1)!.date;

/** "15 January" */
export const dayText = (day: Day) =>
  t('{day} {month}', { day: dateOf(day), month: t(MONTH_NAMES[monthOf(day) - 1]) });

/** "Friday 15 January" */
export const longDayText = (day: Day) => `${t(WEEKDAYS[weekdayOf(day)])} ${dayText(day)}`;

/** 14.4 is "2 pm". The times are rough, so there are no minutes. */
export function hourText(hour: number): string {
  const rounded = Math.round(hour) % 24;
  if (rounded === 0) return t('midnight');
  if (rounded === 12) return t('noon');
  return t(`${rounded % 12} ${rounded < 12 ? 'am' : 'pm'}`);
}

export interface LegDays {
  leaves: Day;
  back: Day;
}

/** The days on which the person takes this leg, on the way there and on the way back. */
export function legDays(trip: BudgetTrip, days: number, start: Day, leg: Leg): LegDays | null {
  const { leaves, leavesBack } = timesOf(trip, days);
  const dayIn = (way: BudgetTrip['there'], from: number) => {
    const at = way.legs.findIndex(({ connection }) => connection.id === leg.connection.id);
    if (at < 0) return null;
    const before = way.legs.slice(0, at).reduce((sum, { connection }) => sum + connection.hours, 0);
    const waiting = way.legs
      .slice(0, at + 1)
      .reduce((sum, _, index) => sum + waitingBefore(way.legs, index), 0);
    return addDays(start, Math.floor((from + before + waiting) / 24));
  };
  const [first, last] = [dayIn(trip.there, leaves), dayIn(trip.back, leavesBack)];
  return first && last ? { leaves: first, back: last } : null;
}
