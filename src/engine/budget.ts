import { CONFIG } from './config';
import { distanceKm } from './geo';
import { bestDeal, rankRoutes } from './rank';
import type { Candidate } from './rank';
import { findCandidates, findPlace } from './searchTrip';
import type { Area, HotelKind, Mode, Month, Network, Place, Route } from './types';

export interface StayQuery {
  from: string;
  /** Rupees per person for the whole trip. */
  budget: number;
  days: number;
  month: Month;
  travellers?: number;
  /** The usual is a simple room. */
  hotel?: HotelKind;
  /** Someone who is afraid of flying says "no flights". */
  avoid?: readonly Mode[];
}

export interface BudgetQuery extends StayQuery {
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
  /** What nearly everyone pays for once there, such as a safari. */
  once: number;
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
  /** Every trip that fits the days and the money, in no special order. */
  trips: readonly BudgetTrip[];
  /** Trips that need more days or more money. */
  others: readonly BudgetTrip[];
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
    const group = groups.get(mode);
    if (group) group.push(route);
    else groups.set(mode, [route]);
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

/** A room is shared by two. Someone who travels alone pays for all of it. */
export function hotelPerNight(place: Place, hotel: HotelKind, travellers: number): number {
  if (hotel === 'budget') return place.dailyCost.stay;
  return Math.round((place.rooms[hotel] * Math.ceil(travellers / 2)) / travellers);
}

interface Ride {
  there: Candidate;
  back: Candidate;
}

function makeTrip(query: StayQuery, place: Place, mode: Mode, { there, back }: Ride): BudgetTrip {
  const { days, hotel = 'budget', travellers = 1 } = query;
  const travelHours = there.totals.hours + back.totals.hours;
  const daysThere = days - travelHours / 24;
  // 5 days with short travel are 4 nights.
  const nightsThere = Math.max(0, Math.ceil(daysThere) - 1);
  const { food, localTravel } = place.dailyCost;
  const { entry, once } = place;
  const costs: Costs = {
    travel: Math.round(there.totals.price + back.totals.price),
    stay: hotelPerNight(place, hotel, travellers) * nightsThere,
    food: food * days,
    localTravel: localTravel * Math.max(0, Math.ceil(daysThere)),
    entry: entry ? entry.cost + (entry.perNight ?? 0) * nightsThere : 0,
    once: once?.cost ?? 0,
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

export const missingDays = ({ place, daysThere }: BudgetTrip) =>
  Math.max(0, place.minDays - daysThere);

/** Nothing fits, so prefer a trip that only needs more money over one that needs more days. */
export const byCloseness = (a: BudgetTrip, b: BudgetTrip) =>
  missingDays(a) - missingDays(b) || a.cost - b.cost;

interface BestRides {
  /** What someone with this kind of hotel would book. */
  deal: Readonly<Record<HotelKind, Ride>>;
  /** The cheapest seats, if that costs too much. */
  price: Ride;
}
/** The best rides for each kind of transport. */
type Rides = ReadonlyMap<Mode, BestRides>;
type RideQuery = Pick<StayQuery, 'from' | 'month' | 'travellers'>;

/** The routes do not change with the days, the money or the hotel, so they are only looked up once. */
const knownRides = new WeakMap<Network, Map<string, Rides>>();
function findRides(network: Network, query: RideQuery, place: Place): Rides {
  const { from, month, travellers = 1 } = query;
  const known = knownRides.get(network) ?? new Map<string, Rides>();
  knownRides.set(network, known);
  const key = [from, place.id, month, travellers].join('|');
  const rides = known.get(key) ?? listRides(network, query, place);
  known.set(key, rides);
  return rides;
}

function listRides(network: Network, query: RideQuery, place: Place): Rides {
  const { from, month, travellers = 1 } = query;
  const find = (start: string, end: string) =>
    groupByMode(findCandidates(network, { from: start, to: end, month, travellers }));
  const there = find(from, place.id);
  const back = find(place.id, from);

  const rides = new Map<Mode, BestRides>();
  for (const [mode, routes] of there) {
    const routesBack = back.get(mode);
    if (!routesBack) continue;
    const pick = (best: (group: readonly Candidate[]) => Candidate): Ride => ({
      there: best(routes),
      back: best(routesBack),
    });
    const dealFor = (hotel: HotelKind) =>
      pick((group) => bestDeal(group, CONFIG.plan.worth[hotel]));
    rides.set(mode, {
      deal: { budget: dealFor('budget'), mid: dealFor('mid'), expensive: dealFor('expensive') },
      price: pick((group) => rankRoutes(group, 'price')[0]),
    });
  }
  return rides;
}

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
  const { avoid = [], hotel = 'budget' } = query;
  const ways: BudgetTrip[] = [];
  for (const [mode, { deal, price }] of findRides(network, query, place)) {
    if (avoid.includes(mode)) continue;
    const trips = [deal[hotel], price].map((ride) => makeTrip(query, place, mode, ride));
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
export const isClosed = ({ closed }: Place, month: Month) =>
  closed?.months.includes(month) ?? false;

type GoalQuery = Pick<BudgetQuery, 'from' | 'month' | 'area'>;

/** The places where a trip in this month can go to. */
function listGoals(network: Network, { from, month, area }: GoalQuery): Place[] {
  const start = findPlace(network, from);
  return network.places.filter(
    (place) =>
      place.roles.includes('destination') &&
      place.id !== from &&
      distanceKm(start, place) > CONFIG.plan.sameTownKm &&
      !isClosed(place, month) &&
      (!area || (area === 'abroad') === Boolean(place.entry)),
  );
}

/** One trip to each place, in two lists: those that fit, and those that need more. */
export function searchBudget(network: Network, query: BudgetQuery): BudgetResult {
  const all = listGoals(network, query)
    .map((place) => planPlace(network, query, place)?.best)
    .filter((trip): trip is BudgetTrip => trip !== undefined);
  return { trips: all.filter(fits), others: all.filter((trip) => !fits(trip)) };
}

/** Looks up the routes before a search needs them. Every step is one place, so it can be interrupted. */
export function* prepareRides(network: Network, query: GoalQuery & RideQuery): Generator<void> {
  for (const place of listGoals(network, query)) {
    findRides(network, query, place);
    yield;
  }
}

/** For each place that the days allow, the cheapest trip. The money plays no part. */
export function listCheapest(network: Network, query: Omit<BudgetQuery, 'budget'>): BudgetTrip[] {
  const { avoid = [] } = query;
  const wide = { ...query, budget: Infinity };
  return listGoals(network, wide).flatMap((place) => {
    const trips = [...findRides(network, wide, place)]
      .filter(([mode]) => mode !== 'car' && !avoid.includes(mode))
      .map(([mode, { price }]) => makeTrip(wide, place, mode, price))
      .filter(({ tooShort }) => !tooShort)
      .sort((a, b) => a.cost - b.cost);
    return trips.slice(0, 1);
  });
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
