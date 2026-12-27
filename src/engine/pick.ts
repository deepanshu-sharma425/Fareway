import { CONFIG } from './config';
import { distanceKm } from './geo';
import type { Match } from './match';
import type { Interest, Month, Place } from './types';
import { between, weatherIn } from './weather';

/** What the person asks for after the first picks. */
export type Change = 'match' | 'cheaper' | 'closer' | 'warmer' | 'cooler' | 'lessKnown';

/** 1 for two hill stations in the same valley, 0 for a beach and a fort at two ends of India. */
export function alike(a: Place, b: Place): number {
  const near = 1 - between(distanceKm(a, b), 60, 500);
  const kinds = new Set([...Object.keys(a.offers), ...Object.keys(b.offers)] as Interest[]);
  let both = 0;
  let either = 0;
  for (const kind of kinds) {
    const [one, other] = [a.offers[kind]?.[0] ?? 0, b.offers[kind]?.[0] ?? 0];
    both += Math.min(one, other);
    either += Math.max(one, other);
  }
  return 0.6 * near + 0.4 * (either === 0 ? 0 : both / either);
}

/** The best one that is not like those above it. */
function pickNext(matches: readonly Match[], picked: readonly Match[]): Match | undefined {
  const worth = ({ trip, score }: Match) =>
    score -
    CONFIG.match.pick.alike *
      Math.max(0, ...picked.map((other) => alike(trip.place, other.trip.place)));
  return matches
    .filter((match) => !picked.includes(match))
    .reduce<Match | undefined>(
      (best, match) => (!best || worth(match) > worth(best) ? match : best),
      undefined,
    );
}

/** The best match, then a good one that costs less, then a good one that fewer people know. */
export function pickThree(ranked: readonly Match[]): Match[] {
  const { cheaper, lessKnown, costsLess } = CONFIG.match.pick;
  const [best] = ranked;
  if (!best) return [];

  const picked = [best];
  const add = (matches: readonly Match[]) => {
    const next = pickNext(matches, picked) ?? pickNext(ranked, picked);
    if (next) picked.push(next);
  };
  add(
    ranked.filter(
      ({ trip, score }) => score >= best.score - cheaper && trip.cost <= costsLess * best.trip.cost,
    ),
  );
  const hasLessKnown = picked.some(({ trip }) => trip.place.lessKnown);
  add(
    hasLessKnown
      ? []
      : ranked.filter(({ trip, score }) => trip.place.lessKnown && score >= best.score - lessKnown),
  );
  return picked;
}

const wishesOf = ({ parts }: Match) => parts.find(({ kind }) => kind === 'wishes')?.score ?? 0;

const highIn = (match: Match, month: Month) => weatherIn(match.trip.place, month)?.high ?? 20;

/** The places that still fit well, in another order. */
export function reorder(ranked: readonly Match[], change: Change, month: Month): Match[] {
  const [best] = ranked;
  if (!best) return [];
  // Cheaper is no help when the beach is gone.
  const good = ranked.filter(
    (match) =>
      match.score >= best.score - CONFIG.match.pick.range &&
      wishesOf(match) >= CONFIG.match.pick.sameWishes * wishesOf(best),
  );
  switch (change) {
    case 'match':
      return [...ranked];
    case 'cheaper':
      return good.sort((a, b) => a.trip.cost - b.trip.cost);
    case 'closer':
      return good.sort((a, b) => a.trip.there.totals.hours - b.trip.there.totals.hours);
    case 'warmer':
      return good.sort((a, b) => highIn(b, month) - highIn(a, month));
    case 'cooler':
      return good.sort((a, b) => highIn(a, month) - highIn(b, month));
    case 'lessKnown':
      return good.filter(({ trip }) => trip.place.lessKnown);
  }
}

/** What makes this trip different from the best match. null when there is nothing special. */
export function labelFor(match: Match, best: Match, month: Month): string | null {
  if (match === best) return 'Best match';
  const { trip } = match;
  if (trip.cost <= CONFIG.match.pick.costsLess * best.trip.cost) return 'Costs less';
  if (trip.place.lessKnown && !best.trip.place.lessKnown) return 'Less known';
  const [hours, bestHours] = [trip.there.totals.hours, best.trip.there.totals.hours];
  if (hours <= 0.7 * bestHours && bestHours - hours >= 3) return 'Shorter way';
  const degrees = highIn(match, month) - highIn(best, month);
  if (degrees >= 7) return 'Warmer';
  if (degrees <= -7) return 'Cooler';
  return trip.place.lessKnown ? 'Less known' : null;
}
