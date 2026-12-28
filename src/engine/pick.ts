import { t } from '@/i18n';

import { CONFIG } from './config';
import { distanceKm } from './geo';
import type { Match } from './match';
import { formatRupees } from './prosCons';
import type { Interest, Month, Place } from './types';
import { between, weatherIn } from './weather';

/** What the person asks for after the first picks. */
export const CHANGES = ['match', 'cheaper', 'closer', 'warmer', 'cooler', 'lessKnown'] as const;
export type Change = (typeof CHANGES)[number];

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

/** 1 when the person asked for nothing special. */
function wishesOf({ parts }: Match): number {
  const part = parts.find(({ kind }) => kind === 'wishes');
  return part?.weight === CONFIG.match.weights.wishes ? part.score : 1;
}

/**
 * The best match and those that are nearly as good. A place far below it, or one without the snow
 * that the person asked for, is no choice, however cheap or unknown it is.
 */
export function goodMatches(ranked: readonly Match[]): Match[] {
  const [best] = ranked;
  const { range, sameWishes } = CONFIG.match.pick;
  return ranked.filter(
    (match) => match.score >= best.score - range && wishesOf(match) >= sameWishes * wishesOf(best),
  );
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

  const good = goodMatches(ranked);
  const picked = [best];
  const add = (matches: readonly Match[]) => {
    const next = pickNext(matches, picked) ?? pickNext(good, picked) ?? pickNext(ranked, picked);
    if (next) picked.push(next);
  };
  add(
    good.filter(
      ({ trip, score }) => score >= best.score - cheaper && trip.cost <= costsLess * best.trip.cost,
    ),
  );
  const hasLessKnown = picked.some(({ trip }) => trip.place.lessKnown);
  add(
    hasLessKnown
      ? []
      : good.filter(({ trip, score }) => trip.place.lessKnown && score >= best.score - lessKnown),
  );
  return picked;
}

const highIn = (match: Match, month: Month) => weatherIn(match.trip.place, month)?.high ?? 20;

/** How much better than the best match this trip is, in rupees, hours or degrees. */
function gainOf(match: Match, best: Match, change: Change, month: Month): number {
  const { place, cost, there } = match.trip;
  switch (change) {
    case 'match':
      return match.score - best.score;
    case 'cheaper':
      return best.trip.cost - cost;
    case 'closer':
      return best.trip.there.totals.hours - there.totals.hours;
    case 'warmer':
      return highIn(match, month) - highIn(best, month);
    case 'cooler':
      return highIn(best, month) - highIn(match, month);
    case 'lessKnown':
      return place.lessKnown ? match.score : 0;
  }
}

/** Places that still fit well and are really cheaper, closer or warmer than the best match. */
export function reorder(ranked: readonly Match[], change: Change, month: Month): Match[] {
  const [best] = ranked;
  if (!best) return [];
  if (change === 'match') return pickThree(ranked);
  const { leastGain } = CONFIG.match.pick;
  const gain = (match: Match) => gainOf(match, best, change, month);
  return goodMatches(ranked)
    .filter((match) => match !== best && gain(match) >= leastGain[change])
    .sort((a, b) => gain(b) - gain(a));
}

/** "Warmer" is only there when a warmer place fits. */
export const listChanges = (ranked: readonly Match[], month: Month): Change[] =>
  CHANGES.filter((change) => reorder(ranked, change, month).length > 0);

/** "₹2,300 less" or "8° warmer" than the best match */
export function gainText(match: Match, best: Match, change: Change, month: Month): string {
  const gain = gainOf(match, best, change, month);
  switch (change) {
    case 'match':
      return '';
    case 'cheaper':
      return t('{price} less', { price: formatRupees(gain) });
    case 'closer':
      return t('{hours} h shorter', { hours: Math.round(gain) });
    case 'warmer':
      return t('{degrees}° warmer', { degrees: Math.round(gain) });
    case 'cooler':
      return t('{degrees}° cooler', { degrees: Math.round(gain) });
    case 'lessKnown':
      return 'Less known';
  }
}

/** What makes each trip different from the best match. No two of them say the same. */
export function labelPicks(picks: readonly Match[], best: Match, month: Month): (string | null)[] {
  const { costsLess } = CONFIG.match.pick;
  const used = new Set<string>();
  return picks.map((match) => {
    const { cost, there, place } = match.trip;
    const hours = best.trip.there.totals.hours;
    const degrees = gainOf(match, best, 'warmer', month);
    const label = [
      match === best && 'Best match',
      cost <= costsLess * best.trip.cost && 'Costs less',
      place.lessKnown && 'Less known',
      there.totals.hours <= 0.7 * hours && hours - there.totals.hours >= 3 && 'Shorter way',
      degrees >= 7 && 'Warmer',
      degrees <= -7 && 'Cooler',
    ].find((text) => text && !used.has(text));
    if (!label) return null;
    used.add(label);
    return label;
  });
}
