import type { Match } from '@/engine/match';
import { goodMatches, pickThree } from '@/engine/pick';
import { hasAltitudeRisk } from '@/engine/prosCons';
import type { Network, Place } from '@/engine/types';

import { MODE_NAMES, modesOf } from './trip';
import { understoodText } from './wish';

/**
 * A trip that fits, as the app sends it to the AI. The app has worked it out already, and the free
 * server has too little computing time to do it again.
 */
export interface Choice {
  place: string;
  /** How well it fits, 0 to 100. */
  score: number;
  /** "train and bus" */
  way: string;
  /** One way. */
  hours: number;
  daysThere: number;
  /** Rupees per person. */
  cost: number;
  moneyLeft: number;
  altitudeRisk: boolean;
}

/** Enough to choose from, and few enough for the free AI, which reads only so much in a minute. */
export const MAX_CHOICES = 12;

export const toChoice = ({ trip, score }: Match): Choice => ({
  place: trip.place.id,
  score: Math.min(100, Math.round(score)),
  // The AI reads English, also when the person reads Hindi.
  way: modesOf(trip.there.legs)
    .map((mode) => MODE_NAMES[mode])
    .join(' and '),
  hours: trip.there.totals.hours,
  daysThere: Math.round(trip.daysThere * 10) / 10,
  cost: trip.cost,
  moneyLeft: trip.moneyLeft,
  altitudeRisk: hasAltitudeRisk(trip.there),
});

/**
 * The AI chooses only between trips that are nearly as good as the best one, because it does not
 * weigh snow, days and money as well as the app does. The app gives no points for words that it did
 * not understand, so then the AI may look further.
 */
export function listChoices(ranked: readonly Match[], wish: string): Choice[] {
  const isUnclear = wish !== '' && understoodText(wish) === '';
  const good = new Set([...goodMatches(ranked), ...pickThree(ranked)]);
  return ranked
    .filter((match) => isUnclear || good.has(match))
    .slice(0, MAX_CHOICES)
    .map(toChoice);
}

export type PlaceChoice = Omit<Choice, 'place'> & { place: Place };

const isAmount = (value: unknown, max: number): value is number =>
  typeof value === 'number' && value >= 0 && value <= max;

/** Keeps the choices that make sense, each with its place from our own list. */
export function readChoices(network: Network, value: unknown): PlaceChoice[] {
  const found = new Map<string, PlaceChoice>();
  for (const item of Array.isArray(value) ? value.slice(0, MAX_CHOICES) : []) {
    const { score, way, hours, daysThere, cost, moneyLeft, altitudeRisk, ...rest } = (item ??
      {}) as Partial<Choice>;
    const place = network.places.find(({ id }) => id === rest.place);
    const isWay = typeof way === 'string' && /^[a-z ,]{1,40}$/.test(way);
    if (!place || !isWay || typeof altitudeRisk !== 'boolean') continue;
    if (!isAmount(score, 100) || !isAmount(hours, 200) || !isAmount(daysThere, 30)) continue;
    if (!isAmount(cost, 1_000_000) || !isAmount(moneyLeft, 500_000)) continue;
    found.set(place.id, { place, score, way, hours, daysThere, cost, moneyLeft, altitudeRisk });
  }
  return [...found.values()];
}
