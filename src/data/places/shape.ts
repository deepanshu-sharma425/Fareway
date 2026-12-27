import type { Month, Place } from '../../engine/types';

/** A place as it is written in these files. index.ts makes the Place that the app uses. */
export interface Destination extends Pick<
  Place,
  | 'id'
  | 'name'
  | 'state'
  | 'offers'
  | 'bestMonths'
  | 'snowMonths'
  | 'closed'
  | 'effort'
  | 'children'
  | 'lessKnown'
  | 'careful'
  | 'dailyCost'
  | 'once'
  | 'about'
  | 'entry'
> {
  /** Latitude, longitude and metres above the sea. */
  at: readonly [lat: number, lon: number, altitudeM: number];
  /** The usual is only destination. */
  roles?: Place['roles'];
  /** It has a railway station. */
  station?: boolean;
  /** Scheduled flights serve it, even if the airport is outside the town. */
  airport?: boolean;
  /** The fewest days that are worth it, and the days that fill the place. */
  days: readonly [min: number, full: number];
  /** Rupees per night for a room for two, with tax: mid-range and expensive. */
  rooms: readonly [mid: number, expensive: number];
}

/** The plains of India are mild and dry from October to March. */
export const COOL_MONTHS: readonly Month[] = [10, 11, 12, 1, 2, 3];
