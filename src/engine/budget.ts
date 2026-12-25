import { CONFIG } from './config';
import { rankRoutes } from './rank';
import type { Candidate } from './rank';
import { findCandidates } from './searchTrip';
import type { Area, Filter, Mode, Month, Network, Place, PlaceTag, Route } from './types';

export interface StayQuery {
  from: string;
  /** Rupees per person for the whole trip. */
  budget: number;
  days: number;
  month: Month;
  travellers?: number;
}

export interface BudgetQuery extends StayQuery {
  tag?: PlaceTag;
  area?: Area;
}

/** Rupees per person. */
export interface Costs {
  travel: number;
  stay: number;
  food: number;
  localTravel: number;
  /** Visa and entry fees. */
  entry: number;
}

/** A whole trip to one place with one kind of transport, there and back. */
export interface BudgetTrip {
  place: Place;
  mode: Mode;
  there: Candidate;
  back: Candidate;
  costs: Costs;
  cost: number;
  moneyLeft: number;
  /** Travel hours of both ways. */
  travelHours: number;
  /** Days left after the travel hours of both ways. */
  daysThere: number;
  nightsThere: number;
  overBudget: boolean;
  tooShort: boolean;
}

export interface PlacePlan {
  /** The best trip that fits the budget and the days. If none does, the one that is closest. */
  best: BudgetTrip;
  /** One trip for each kind of transport, the fastest first. */
  ways: readonly BudgetTrip[];
}

export interface BudgetResult {
  trips: readonly BudgetTrip[];
  /** Set only when nothing fits, so the screen is never empty. */
  closest: BudgetTrip | null;
}

export const fits = (trip: BudgetTrip) => !trip.overBudget && !trip.tooShort;

/** People say "by flight" also when a bus takes them to the airport. */
function mainMode(route: Route): Mode {
  if (route.some(({ connection }) => connection.mode === 'flight')) return 'flight';
  const hours = new Map<Mode, number>();
  for (const { connection } of route) {
    hours.set(connection.mode, (hours.get(connection.mode) ?? 0) + connection.hours);
  }
  return [...hours].reduce((best, item) => (item[1] > best[1] ? item : best))[0];
}

/** Without the hotel nights, or a night train could hide a big detour. */
const hoursOnTheWay = ({ totals }: Candidate) =>
  totals.hours - totals.nights.length * CONFIG.night.hours;

function groupByMode(routes: readonly Candidate[]): Map<Mode, Candidate[]> {
  const groups = new Map<Mode, Candidate[]>();
  for (const route of routes) {
    const mode = mainMode(route.legs);
    groups.set(mode, [...(groups.get(mode) ?? []), route]);
  }
  // Nobody who asks for a flight wants two night trains first, only to save ₹600.
  for (const [mode, group] of groups) {
    const limit = Math.min(...group.map(hoursOnTheWay)) * CONFIG.plan.slowest;
    groups.set(
      mode,
      group.filter((route) => hoursOnTheWay(route) <= limit),
    );
  }
  return groups;
}

function makeTrip(
  query: StayQuery,
  place: Place,
  mode: Mode,
  there: Candidate,
  back: Candidate,
): BudgetTrip {
  const travelHours = there.totals.hours + back.totals.hours;
  const daysThere = query.days - travelHours / 24;
  // 5 days with short travel are 4 nights.
  const nightsThere = Math.max(0, Math.ceil(daysThere) - 1);
  const { stay, food, localTravel } = place.dailyCost;
  const costs: Costs = {
    travel: Math.round(there.totals.price + back.totals.price),
    stay: stay * nightsThere,
    food: food * query.days,
    localTravel: localTravel * Math.max(0, Math.ceil(daysThere)),
    entry: place.entry?.cost ?? 0,
  };
  const cost = Object.values(costs).reduce((sum, item) => sum + item, 0);
  return {
    place,
    mode,
    there,
    back,
    costs,
    cost,
    moneyLeft: query.budget - cost,
    travelHours,
    daysThere,
    nightsThere,
    overBudget: cost > query.budget,
    tooShort: daysThere < place.minDays,
  };
}

const missingDays = ({ place, daysThere }: BudgetTrip) => Math.max(0, place.minDays - daysThere);

/** Nothing fits, so prefer a trip that only needs more money over one that needs more days. */
const byCloseness = (a: BudgetTrip, b: BudgetTrip) =>
  missingDays(a) - missingDays(b) || a.cost - b.cost;

/** The most comfortable seats that the budget allows. */
const FILTERS: readonly Filter[] = ['comfort', 'mix', 'price'];

/** The fastest way that the budget allows. If two take about as long, the cheaper one. */
function pickBest(ways: readonly BudgetTrip[]): BudgetTrip {
  const fitting = ways.filter(fits);
  if (fitting.length === 0) return [...ways].sort(byCloseness)[0];
  const fastest = Math.min(...fitting.map(({ travelHours }) => travelHours));
  return fitting
    .filter(({ travelHours }) => travelHours - fastest < CONFIG.plan.sameHours)
    .sort((a, b) => a.cost - b.cost)[0];
}

/** null when no route is open in this month. */
export function planPlace(network: Network, query: StayQuery, place: Place): PlacePlan | null {
  const { from, month, travellers = 1 } = query;
  const find = (start: string, end: string) =>
    groupByMode(findCandidates(network, { from: start, to: end, month, travellers }));
  const there = find(from, place.id);
  const back = find(place.id, from);

  const ways: BudgetTrip[] = [];
  for (const [mode, routes] of there) {
    const routesBack = back.get(mode);
    if (!routesBack) continue;
    const trips = FILTERS.map((filter) =>
      makeTrip(
        query,
        place,
        mode,
        rankRoutes(routes, filter)[0],
        rankRoutes(routesBack, filter)[0],
      ),
    );
    ways.push(trips.find(fits) ?? [...trips].sort(byCloseness)[0]);
  }
  if (ways.length === 0) return null;

  // Not everyone has a car, so it is only the best way when there is no other.
  const shared = ways.filter(({ mode }) => mode !== 'car');
  const choices = shared.some(fits) || !ways.some(fits) ? shared : ways;
  return {
    best: pickBest(choices.length > 0 ? choices : ways),
    ways: ways.sort((a, b) => a.travelHours - b.travelHours),
  };
}

export const isInSeason = (place: Place, month: Month) => place.bestMonths.includes(month);

/** The places that fit: in season first, then the most time there. */
export function searchBudget(network: Network, query: BudgetQuery): BudgetResult {
  const trips = network.places
    .filter(({ id, roles }) => roles.includes('destination') && id !== query.from)
    .filter(({ tags }) => !query.tag || tags.includes(query.tag))
    .filter(({ entry }) => !query.area || (query.area === 'abroad') === Boolean(entry))
    .map((place) => planPlace(network, query, place)?.best)
    .filter((trip): trip is BudgetTrip => trip !== undefined);

  const season = ({ place }: BudgetTrip) => Number(isInSeason(place, query.month));
  const fitting = trips
    .filter(fits)
    .sort(
      (a, b) => season(b) - season(a) || b.daysThere - a.daysThere || b.moneyLeft - a.moneyLeft,
    );
  return {
    trips: fitting,
    closest: fitting.length > 0 ? null : ([...trips].sort(byCloseness)[0] ?? null),
  };
}

export interface TimeProblem {
  /** Add this many days to get the same time at the place. */
  extraDays: number;
  /** A way with fewer hours and enough time there. null when there is none. */
  faster: BudgetTrip | null;
  /** Travel hours that the faster way saves. */
  extraHours: number;
}

/**
 * A slower way takes time away from the place. This compares it with the days that the person
 * wanted there, and never accepts less than the place needs.
 */
export function findTimeProblem(
  trip: BudgetTrip,
  { best, ways }: PlacePlan,
  daysWanted: number,
): TimeProblem | null {
  const missing = Math.max(missingDays(trip), daysWanted - trip.daysThere - CONFIG.plan.spareDays);
  if (missing <= 0) return null;

  const others = ways.filter(({ mode }) => mode !== 'car').sort((a, b) => a.cost - b.cost);
  const faster = [best, ...others].find(
    (way) => way.travelHours < trip.travelHours && !way.tooShort,
  );
  return {
    extraDays: Math.ceil(missing),
    faster: faster ?? null,
    extraHours: faster ? trip.travelHours - faster.travelHours : 0,
  };
}
