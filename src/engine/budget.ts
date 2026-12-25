import { rankRoutes } from './rank';
import type { Candidate } from './rank';
import { findCandidates } from './searchTrip';
import type { Month, Network, Place, PlaceTag } from './types';

export interface BudgetQuery {
  from: string;
  budget: number;
  days: number;
  month: Month;
  travellers?: number;
  tag?: PlaceTag;
}

export interface BudgetTrip {
  place: Place;
  there: Candidate;
  back: Candidate;
  cost: number;
  moneyLeft: number;
  /** Days left after the travel hours of both ways. */
  daysThere: number;
}

export interface BudgetResult {
  trips: readonly BudgetTrip[];
  /** Set only when nothing fits, so the screen is never empty. */
  closest: (BudgetTrip & { overBudget: boolean; tooShort: boolean }) | null;
}

function planTrip(network: Network, query: BudgetQuery, place: Place): BudgetTrip | null {
  const { from, month, travellers = 1 } = query;
  const cheapest = (a: string, b: string) =>
    rankRoutes(findCandidates(network, { from: a, to: b, month, travellers }), 'price')[0];
  const there = cheapest(from, place.id);
  const back = cheapest(place.id, from);
  if (!there || !back) return null;

  const { stay, food, localTravel } = place.dailyCost;
  const cost = Math.round(
    there.totals.price + back.totals.price + (stay + food + localTravel) * query.days,
  );
  return {
    place,
    there,
    back,
    cost,
    moneyLeft: query.budget - cost,
    daysThere: query.days - (there.totals.hours + back.totals.hours) / 24,
  };
}

export function searchBudget(network: Network, query: BudgetQuery): BudgetResult {
  const trips = network.places
    .filter((place) => place.roles.includes('destination') && place.id !== query.from)
    .filter((place) => !query.tag || place.tags.includes(query.tag))
    .map((place) => planTrip(network, query, place))
    .filter((trip): trip is BudgetTrip => trip !== null);

  const isTooShort = (trip: BudgetTrip) => trip.daysThere < trip.place.minDays;
  const fits = trips
    .filter((trip) => trip.moneyLeft >= 0 && !isTooShort(trip))
    .sort((a, b) => b.daysThere - a.daysThere || b.moneyLeft - a.moneyLeft);
  if (fits.length > 0) return { trips: fits, closest: null };

  // Nothing fits. Prefer a place that only needs more money over one that also needs more days.
  const [closest] = [...trips].sort(
    (a, b) => Number(isTooShort(a)) - Number(isTooShort(b)) || a.cost - b.cost,
  );
  return {
    trips: [],
    closest: closest
      ? { ...closest, overBudget: closest.moneyLeft < 0, tooShort: isTooShort(closest) }
      : null,
  };
}
