import type { BudgetTrip } from '@/engine/budget';
import { hasAltitudeRisk } from '@/engine/prosCons';
import type { Network, Place } from '@/engine/types';

import { wayText } from './trip';

/**
 * A place that fits, as the app sends it to the AI. The app has worked it out already, and the free
 * server has too little computing time to do it again.
 */
export interface Choice {
  place: string;
  /** "train and bus" */
  way: string;
  /** One way. */
  hours: number;
  daysThere: number;
  moneyLeft: number;
  altitudeRisk: boolean;
}

export const toChoice = ({ place, there, daysThere, moneyLeft }: BudgetTrip): Choice => ({
  place: place.id,
  way: wayText(there.legs),
  hours: there.totals.hours,
  daysThere: Math.round(daysThere * 10) / 10,
  moneyLeft,
  altitudeRisk: hasAltitudeRisk(there),
});

export type PlaceChoice = Omit<Choice, 'place'> & { place: Place };

const isAmount = (value: unknown, max: number): value is number =>
  typeof value === 'number' && value >= 0 && value <= max;

/** Keeps the choices that make sense, each with its place from our own list. */
export function readChoices(network: Network, value: unknown): PlaceChoice[] {
  const found = new Map<string, PlaceChoice>();
  for (const item of Array.isArray(value) ? value.slice(0, network.places.length) : []) {
    const { way, hours, daysThere, moneyLeft, altitudeRisk, ...rest } = (item ??
      {}) as Partial<Choice>;
    const place = network.places.find(({ id }) => id === rest.place);
    const isWay = typeof way === 'string' && /^[a-z ,]{1,40}$/.test(way);
    if (!place || !isWay || typeof altitudeRisk !== 'boolean') continue;
    if (!isAmount(hours, 200) || !isAmount(daysThere, 30) || !isAmount(moneyLeft, 500_000))
      continue;
    found.set(place.id, { place, way, hours, daysThere, moneyLeft, altitudeRisk });
  }
  return [...found.values()];
}
