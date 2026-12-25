import { network } from '@/data/network';
import type { Leg, Mode, Month, Place, PlaceRole, TripQuery } from '@/engine/types';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** [10, 11, 12, 1, 2] becomes "October to February", and [3, 9] "March, September". */
export function monthsText(months: readonly Month[]): string {
  const has = (month: number) => months.includes((((month - 1 + 12) % 12) + 1) as Month);
  const name = (month: number) => MONTH_NAMES[(month - 1 + 12) % 12];
  if (months.length === 12) return 'every month';
  return months
    .filter((month) => !has(month - 1))
    .map((start) => {
      let end: number = start;
      while (has(end + 1)) end += 1;
      return end === start ? name(start) : `${name(start)} to ${name(end)}`;
    })
    .join(', ');
}

const withRole = (role: PlaceRole) => network.places.filter(({ roles }) => roles.includes(role));

export const STARTS = withRole('start');
export const DESTINATIONS = withRole('destination');
export const MAX_TRAVELLERS = 6;

export const countText = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const peopleText = (count: number) => countText(count, 'person', 'people');

/** 14.5 becomes "14.5 h" and 14 becomes "14 h". */
export const hoursText = (hours: number) => `${Math.round(hours * 10) / 10} h`;

/** 3.46 becomes "3.5 days". Never less than zero. */
export const daysText = (days: number) => countText(Math.max(0, Math.round(days * 10) / 10), 'day');

export const routeId = (legs: readonly Leg[]) =>
  legs.map(({ connection }) => connection.id).join('~');

/** The opposite of routeId. null when the route is not in the data any more. */
export function legsOf(route: string, from: string): Leg[] | null {
  const placeOf = (id: string) => network.places.find((place) => place.id === id);
  const legs: Leg[] = [];
  let here = from;
  for (const id of route.split('~')) {
    const connection = network.connections.find((item) => item.id === id);
    if (!connection || ![connection.from, connection.to].includes(here)) return null;
    const next = connection.from === here ? connection.to : connection.from;
    const [start, end] = [placeOf(here), placeOf(next)];
    if (!start || !end) return null;
    legs.push({ connection, from: start, to: end });
    here = next;
  }
  return legs;
}

export const stopsOf = (legs: readonly Leg[]): Place[] =>
  legs.length > 0 ? [legs[0].from, ...legs.map(({ to }) => to)] : [];

export const MODE_NAMES: Record<Mode, string> = {
  flight: 'flight',
  train: 'train',
  bus: 'bus',
  taxi: 'taxi',
  car: 'your own car',
};

/** "flight" or "train and bus". A short ride to the airport or the station does not count. */
export function wayText(legs: readonly Leg[]): string {
  const total = legs.reduce((sum, { connection }) => sum + connection.hours, 0);
  const hoursBy = (mode: Mode) =>
    legs
      .filter(({ connection }) => connection.mode === mode)
      .reduce((sum, { connection }) => sum + connection.hours, 0);
  return (Object.keys(MODE_NAMES) as Mode[])
    .filter((mode) => hoursBy(mode) >= total * 0.3)
    .sort((a, b) => hoursBy(b) - hoursBy(a))
    .map((mode) => MODE_NAMES[mode])
    .join(' and ');
}

/** Values from a web address or from a request, so they can be anything. */
export type Params = Record<string, unknown>;

export const readChoice = <T extends string>(
  value: unknown,
  choices: readonly T[],
  fallback: T,
): T => choices.find((choice) => choice === value) ?? fallback;

export function readNumber(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : fallback;
}

export const thisMonth = () => (new Date().getMonth() + 1) as Month;

/** On the web anyone can edit the address, so every value from it is checked. */
export function readTrip(params: Params): TripQuery {
  const ids = (places: readonly Place[]) => places.map(({ id }) => id);
  return {
    from: readChoice(params.from, ids(STARTS), STARTS[0].id),
    to: readChoice(params.to, ids(DESTINATIONS), DESTINATIONS[0].id),
    month: readNumber(params.month, 1, 12, thisMonth()) as Month,
    travellers: readNumber(params.travellers, 1, MAX_TRAVELLERS, 1),
  };
}
