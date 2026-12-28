import { getNetwork } from '@/data/network';
import {
  byCloseness,
  listCheapest,
  missingDays,
  planPlace,
  prepareRides,
  searchBudget,
} from '@/engine/budget';
import type { BudgetTrip, PlacePlan } from '@/engine/budget';
import { matchTrip, meetsWishes, rankTrips } from '@/engine/match';
import type { Match, Wishes } from '@/engine/match';
import type { Mode, Place } from '@/engine/types';

import { BUDGETS, MAX_DAYS, toSearch } from './plan';
import type { Plan } from './plan';
import { readWish } from './wish';

/** What the person tapped, together with what they typed. */
export function readWishes(plan: Plan): Wishes & { avoid: readonly Mode[] } {
  const { likes, dislikes, words, wanted, without, ...wish } = readWish(plan.wish);
  return {
    ...wish,
    interests: [...new Set([...plan.likes, ...likes])],
    company: plan.company ?? wish.company,
    dislikes: dislikes.filter((interest) => !plan.likes.includes(interest)),
    words: words.map(({ word }) => word),
    wanted: wanted.flatMap(({ places }) => places),
    without: without.flatMap(({ places }) => places),
  };
}

/** After the page has moved in. */
const START_MS = 600;
/** A part of the time between two pictures of an animation, so that taps still feel quick. */
const WORK_MS = 6;
const PAUSE_MS = 16;

/**
 * Looks up the routes to every place while the person answers the next questions. It takes a slow
 * phone a second or more, and the page that needs it would stand still. Returns how to stop it.
 */
export function prepareMatches(query: Pick<Plan, 'from' | 'month' | 'travellers'>): () => void {
  let timer = setTimeout(() => {
    const places = prepareRides(getNetwork(query.from), query);
    const work = () => {
      const end = performance.now() + WORK_MS;
      while (performance.now() < end) if (places.next().done) return;
      timer = setTimeout(work, PAUSE_MS);
    };
    work();
  }, START_MS);
  return () => clearTimeout(timer);
}

export interface Found {
  /** The trips that fit, the best first. */
  ranked: readonly Match[];
  /** Set only when nothing fits, so the screen is never empty. */
  closest: BudgetTrip | null;
  wishes: Wishes;
}

export function findMatches(plan: Plan): Found {
  const { avoid, ...wishes } = readWishes(plan);
  const { trips, others } = searchBudget(getNetwork(plan.from), { ...toSearch(plan), avoid });
  const ranked = rankTrips(trips, wishes, plan);
  return { ranked, closest: ranked.length > 0 ? null : findClosest(others, wishes, plan), wishes };
}

/** Among the trips that need only a little more, the one that fits best. */
function findClosest(others: readonly BudgetTrip[], wishes: Wishes, plan: Plan): BudgetTrip | null {
  const [cheapest, ...rest] = others
    .filter((trip) => meetsWishes(trip, wishes, plan.month))
    .sort(byCloseness);
  if (!cheapest) return null;
  const near = rest.filter(
    (trip) =>
      missingDays(trip) <= missingDays(cheapest) && trip.cost <= cheapest.cost * NEARLY_AS_CHEAP,
  );
  return rankTrips([cheapest, ...near], wishes, plan)[0]?.trip ?? cheapest;
}
const NEARLY_AS_CHEAP = 1.2;

/** One place for the plan, with every way to get there. null when no way is open this month. */
export const planFor = (plan: Plan, place: Place): PlacePlan | null =>
  planPlace(getNetwork(plan.from), { ...toSearch(plan), avoid: readWishes(plan).avoid }, place);

export const matchFor = (plan: Plan, trip: BudgetTrip): Match =>
  matchTrip(trip, readWishes(plan), plan);

/** For each amount, how many places there are to choose from. */
export function countPlaces(plan: Plan, amounts: readonly number[]): number[] {
  const { avoid, ...wishes } = readWishes(plan);
  const cheapest = listCheapest(getNetwork(plan.from), { ...toSearch(plan), avoid }).filter(
    (trip) => meetsWishes(trip, wishes, plan.month),
  );
  return amounts.map((amount) => cheapest.filter(({ cost }) => cost <= amount).length);
}

/** One small change of the plan that opens a new place. */
export interface Opening {
  change: Partial<Plan>;
  trip: BudgetTrip;
}

const MAX_EXTRA_DAYS = 2;
const MAX_EXTRA_MONEY = 1.6;
const FEW = 2;
const AMOUNTS = [...new Set(Object.values(BUDGETS).flat())].sort((a, b) => a - b);

/** "With 1 more day: Leh." Only for places that would be among the first three. */
export function findOpenings(plan: Plan, ranked: readonly Match[]): Opening[] {
  const known = new Set(ranked.map(({ trip }) => trip.place.id));
  const third = ranked[2]?.score ?? 0;
  const firstNew = (change: Partial<Plan>): Opening[] => {
    const [match] = findMatches({ ...plan, ...change }).ranked.filter(
      ({ trip }) => !known.has(trip.place.id),
    );
    return match && match.score > third ? [{ change, trip: match.trip }] : [];
  };

  const days = Array.from({ length: MAX_EXTRA_DAYS }, (_, index) => plan.days + index + 1).filter(
    (day) => day <= MAX_DAYS,
  );
  const budgets = AMOUNTS.filter(
    (amount) => amount > plan.budget && amount <= plan.budget * MAX_EXTRA_MONEY,
  );
  const openings = [
    ...days.flatMap((day) => firstNew({ days: day })).slice(0, 1),
    ...budgets.flatMap((budget) => firstNew({ budget })).slice(0, 1),
  ];
  if (openings.length > 0 || ranked.length > FEW) return openings;
  // A very small plan needs a little more of both.
  return days
    .flatMap((day) => budgets.flatMap((budget) => firstNew({ days: day, budget })))
    .slice(0, 1);
}
