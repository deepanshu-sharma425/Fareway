import { getNetwork } from '@/data/network';
import { byCloseness, listCheapest, planPlace, searchBudget } from '@/engine/budget';
import type { BudgetTrip, PlacePlan } from '@/engine/budget';
import { matchTrip, meetsWishes, rankTrips } from '@/engine/match';
import type { Match, Wishes } from '@/engine/match';
import type { Mode, Place } from '@/engine/types';

import { BUDGET_RANGE, BUDGETS, toSearch } from './plan';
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
  const [closest = null] =
    ranked.length > 0
      ? []
      : others.filter((trip) => meetsWishes(trip, wishes, plan.month)).sort(byCloseness);
  return { ranked, closest, wishes };
}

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

/** One small change of the plan that opens a better place. */
export interface Opening {
  change: Partial<Plan>;
  trip: BudgetTrip;
}

const MAX_EXTRA_DAYS = 2;
const MAX_EXTRA_MONEY = 1.5;

/** "With 1 more day: Leh." Only for places that fit better than the best one now. */
export function findOpenings(plan: Plan, ranked: readonly Match[]): Opening[] {
  const known = new Set(ranked.map(({ trip }) => trip.place.id));
  const best = ranked[0]?.score ?? 0;
  const firstNew = (change: Partial<Plan>): Opening[] => {
    const [match] = findMatches({ ...plan, ...change }).ranked.filter(
      ({ trip }) => !known.has(trip.place.id),
    );
    return match && match.score > best ? [{ change, trip: match.trip }] : [];
  };

  const days = Array.from({ length: MAX_EXTRA_DAYS }, (_, index) => plan.days + index + 1);
  const money = BUDGETS[plan.area ?? 'both'].filter(
    (amount) => amount > plan.budget && amount <= plan.budget * MAX_EXTRA_MONEY,
  );
  const moreDays = days.filter((day) => day <= 30).flatMap((day) => firstNew({ days: day }));
  const moreMoney = money
    .filter((amount) => amount <= BUDGET_RANGE.max)
    .flatMap((budget) => firstNew({ budget }));
  return [...moreDays.slice(0, 1), ...moreMoney.slice(0, 1)];
}
