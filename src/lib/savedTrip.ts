import type { TripQuery } from '@/engine/types';

/** A route that someone wants to keep. Prices are worked out again each time it is shown. */
export interface NewTrip extends TripQuery {
  /** The ids of the connections, joined with "~". */
  route: string;
}

export interface SavedTrip extends NewTrip {
  id: string;
}

export const isSameTrip = (a: NewTrip, b: NewTrip) =>
  a.route === b.route &&
  a.from === b.from &&
  a.to === b.to &&
  a.month === b.month &&
  a.travellers === b.travellers;
