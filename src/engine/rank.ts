import { CONFIG } from './config';
import type { Filter, Route, RouteTotals } from './types';

export interface Candidate {
  legs: Route;
  totals: RouteTotals;
}

/** ₹1,010 and ₹990 are the same price to a traveller, so compare in steps of ₹50. */
export const roundPrice = (rupees: number) =>
  Math.round(rupees / CONFIG.priceRounding) * CONFIG.priceRounding;

const priceOf = (route: Candidate) => roundPrice(route.totals.price);
const tirednessOf = (route: Candidate) => route.totals.tiredness;

const byPrice = (a: Candidate, b: Candidate) =>
  priceOf(a) - priceOf(b) || tirednessOf(a) - tirednessOf(b);
const byComfort = (a: Candidate, b: Candidate) =>
  tirednessOf(a) - tirednessOf(b) || priceOf(a) - priceOf(b);

/** 0 = the best value found, 1 = the value of the route that wins the other filter. */
function score(value: number, best: number, otherWinner: number): number {
  return otherWinner === best ? 0 : (value - best) / (otherWinner - best);
}

/**
 * Mix looks for a route that is bad at nothing. Its score is the larger of the two scores,
 * so a very cheap route can't hide the fact that it is very tiring.
 */
function rankByMix(routes: readonly Candidate[]): Candidate[] {
  const cheapest = [...routes].sort(byPrice)[0];
  const comfiest = [...routes].sort(byComfort)[0];
  const bestPrice = priceOf(cheapest);
  const bestTiredness = tirednessOf(comfiest);

  return routes
    .map((route) => ({
      route,
      worst: Math.max(
        score(priceOf(route), bestPrice, priceOf(comfiest)),
        score(tirednessOf(route), bestTiredness, tirednessOf(cheapest)),
      ),
      ratio: priceOf(route) / Math.max(bestPrice, 1) + tirednessOf(route) / bestTiredness,
    }))
    .sort((a, b) => a.worst - b.worst || a.ratio - b.ratio)
    .map(({ route }) => route);
}

export function rankRoutes<T extends Candidate>(routes: readonly T[], filter: Filter): T[];
export function rankRoutes(routes: readonly Candidate[], filter: Filter): Candidate[] {
  if (routes.length === 0) return [];
  if (filter === 'mix') return rankByMix(routes);
  return [...routes].sort(filter === 'price' ? byPrice : byComfort);
}

/** Rupees that a person pays to save an hour, or one point of tiredness. */
export interface Worth {
  hour: number;
  tiredness: number;
}

/** The best deal for this person: a sleeper train for one, a taxi from the station for another. */
export function bestDeal(routes: readonly Candidate[], worth: Worth): Candidate {
  const price = ({ totals }: Candidate) =>
    totals.price + totals.hours * worth.hour + totals.tiredness * worth.tiredness;
  return routes.reduce((best, route) => (price(route) < price(best) ? route : best));
}

/**
 * Drops routes that nobody would pick, like Delhi to Srinagar through Jaipur. The detour rule
 * lets that one in, but another route is cheaper, faster and less tiring at the same time.
 */
export function dropClearlyWorse<T extends Candidate>(routes: readonly T[]): T[] {
  const beats = (a: Candidate, b: Candidate) =>
    (['price', 'hours', 'tiredness'] as const).every(
      (key) => a.totals[key] * CONFIG.clearlyWorse <= b.totals[key],
    );
  return routes.filter((route) => !routes.some((other) => beats(other, route)));
}

const placesAndModes = (route: Route) =>
  route.map((leg) => `${leg.from.id}-${leg.connection.mode}-${leg.to.id}`).join('|');

/** Sleeper and 3AC on the same train line look alike, so keep only the better ranked one. */
export function dropLookalikes<T extends Candidate>(ranked: readonly T[]): T[] {
  const seen = new Set<string>();
  return ranked.filter((route) => {
    const key = placesAndModes(route.legs);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
