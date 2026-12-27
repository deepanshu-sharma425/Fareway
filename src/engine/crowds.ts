import type { Crowd, Month, Place } from './types';

/** How full the place is in this month. Our own estimate. */
export const crowdIn = ({ crowds }: Place, month: Month): Crowd | null =>
  crowds?.[month - 1] ?? null;

export const CROWD_NAMES: Record<Crowd, string> = {
  1: 'quiet',
  2: 'not too full',
  3: 'busy',
  4: 'very full',
};

/** The nearest month that is as good for the place and has fewer people. null when there is none. */
export function quieterMonth(place: Place, month: Month): Month | null {
  const now = crowdIn(place, month);
  if (now === null) return null;
  const away = (other: Month) => Math.min((other - month + 12) % 12, (month - other + 12) % 12);
  return (
    place.bestMonths
      .filter((other) => !place.closed?.months.includes(other) && crowdIn(place, other)! < now)
      .sort((a, b) => crowdIn(place, a)! - crowdIn(place, b)! || away(a) - away(b))[0] ?? null
  );
}
