import { findCity, getNetwork, network } from '@/data/network';
import { formatRupees } from '@/engine/prosCons';
import type { Leg, Mode, Month, TripQuery } from '@/engine/types';
import { t } from '@/i18n';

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

/** Two places, two months or two prices. */
export const rangeText = (from: string, to: string) => t('{from} to {to}', { from, to });

/** "₹1,000 to ₹1,700", but only "₹1,839" when both are the same. */
export function priceText(min: number, max: number): string {
  const [low, high] = [formatRupees(min), formatRupees(max)];
  return low === high ? low : rangeText(low, high);
}

/** [10, 11, 12, 1, 2] becomes "October to February", and [3, 9] "March, September". */
export function monthsText(months: readonly Month[]): string {
  const has = (month: number) => months.includes((((month - 1 + 12) % 12) + 1) as Month);
  const name = (month: number) => t(MONTH_NAMES[(month - 1 + 12) % 12]);
  if (months.length === 12) return t('every month');
  return months
    .filter((month) => !has(month - 1))
    .map((start) => {
      let end: number = start;
      while (has(end + 1)) end += 1;
      return end === start ? name(start) : rangeText(name(start), name(end));
    })
    .join(', ');
}

export const DESTINATIONS = network.places.filter(({ roles }) => roles.includes('destination'));
/** Only for a link without a starting city. The app itself always asks for it. */
const DEFAULT_START = 'delhi';
export const MAX_TRAVELLERS = 6;

export const countText = (count: number, one: string, many = `${one}s`) =>
  t(`{count} ${count === 1 ? one : many}`, { count });

/** "beaches, snow and good food" */
export const listText = (words: readonly string[]) =>
  words.length < 2
    ? words.join('')
    : t('{list} and {last}', { list: words.slice(0, -1).join(', '), last: words.at(-1)! });

export const peopleText = (count: number) => countText(count, 'person', 'people');

/** 14.5 becomes "14.5 h" and 14 becomes "14 h". */
export const hoursText = (hours: number) => t('{count} h', { count: Math.round(hours * 10) / 10 });

/** 3.46 becomes "3.5 days". Never less than zero. */
export const daysText = (days: number) => countText(Math.max(0, Math.round(days * 10) / 10), 'day');

export const routeId = (legs: readonly Leg[]) =>
  legs.map(({ connection }) => connection.id).join('~');

/** The opposite of routeId. null when the route is not in the data any more. */
export function legsOf(route: string, from: string): Leg[] | null {
  const { places, connections } = getNetwork(from);
  const placeOf = (id: string) => places.find((place) => place.id === id);
  const legs: Leg[] = [];
  let here = from;
  for (const id of route.split('~')) {
    const connection = connections.find((item) => item.id === id);
    if (!connection || ![connection.from, connection.to].includes(here)) return null;
    const next = connection.from === here ? connection.to : connection.from;
    const [start, end] = [placeOf(here), placeOf(next)];
    if (!start || !end) return null;
    legs.push({ connection, from: start, to: end });
    here = next;
  }
  return legs;
}

export const MODE_NAMES: Record<Mode, string> = {
  flight: 'flight',
  train: 'train',
  bus: 'bus',
  taxi: 'taxi',
  car: 'your own car',
};

/** What the trip mostly is. A short ride to the airport or the station does not count. */
export function modesOf(legs: readonly Leg[]): Mode[] {
  const total = legs.reduce((sum, { connection }) => sum + connection.hours, 0);
  const hoursBy = (mode: Mode) =>
    legs
      .filter(({ connection }) => connection.mode === mode)
      .reduce((sum, { connection }) => sum + connection.hours, 0);
  return (Object.keys(MODE_NAMES) as Mode[])
    .filter((mode) => hoursBy(mode) >= total * 0.3)
    .sort((a, b) => hoursBy(b) - hoursBy(a));
}

/** "flight" or "train and bus" */
export const wayText = (legs: readonly Leg[]) =>
  listText(modesOf(legs).map((mode) => t(MODE_NAMES[mode])));

/** "Economy flight", or "Economy flight from Lucknow" when the way starts in another city. */
export function labelText(label: string): string {
  const [way, city] = label.split(' from ');
  return city ? t('{way} from {city}', { way: t(way), city: t(city) }) : t(way);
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
  const from = findCity(params.from)?.id ?? DEFAULT_START;
  // Varanasi can be the start or the end of a trip, but not both.
  const ends = DESTINATIONS.map(({ id }) => id).filter((id) => id !== from);
  return {
    from,
    to: readChoice(params.to, ends, ends[0]),
    month: readNumber(params.month, 1, 12, thisMonth()) as Month,
    travellers: readNumber(params.travellers, 1, MAX_TRAVELLERS, 1),
  };
}
