import { CONFIG } from './config';
import { distanceKm } from './geo';
import type { Connection, Leg, Month, Place, Route } from './types';

export type MonthStatus = 'open' | 'risky' | 'closed';

export function statusInMonth(connection: Connection, month: Month): MonthStatus {
  if (!connection.openMonths.includes(month)) return 'closed';
  if (connection.riskyMonths.includes(month)) return 'risky';
  return 'open';
}

/** For each place id, every leg that leaves it. A two-way connection gives two legs. */
export type Graph = ReadonlyMap<string, readonly Leg[]>;

export function buildGraph(places: readonly Place[], connections: readonly Connection[]): Graph {
  const placeById = new Map(places.map((place) => [place.id, place]));
  const graph = new Map<string, Leg[]>(places.map((place) => [place.id, []]));

  for (const connection of connections) {
    const from = placeById.get(connection.from);
    const to = placeById.get(connection.to);
    if (!from || !to) continue; // check:data reports unknown places

    graph.get(from.id)?.push({ connection, from, to });
    if (!connection.oneWay) graph.get(to.id)?.push({ connection, from: to, to: from });
  }
  return graph;
}

/** The same connections come back in every search, so each distance is worked out once. */
const legKm = new WeakMap<Connection, number>();
function kmOf({ connection, from, to }: Leg): number {
  const km = legKm.get(connection) ?? distanceKm(from, to);
  legKm.set(connection, km);
  return km;
}

/** A leg that can be part of a route to the end, with what the search asks about it. */
interface Step {
  leg: Leg;
  km: number;
  /** In a straight line from there to the end. */
  kmLeft: number;
}

interface Limits {
  maxLegs?: number;
  /** Longer routes are left out. This also makes the search faster. */
  maxKm?: number;
}

/** For each place, the places that have a leg to it. A car never joins other legs, so it is left out. */
const comesFrom = new WeakMap<Graph, Map<string, Map<string, Place>>>();
function getSources(graph: Graph): Map<string, Map<string, Place>> {
  const known = comesFrom.get(graph);
  if (known) return known;

  const sources = new Map<string, Map<string, Place>>();
  for (const { connection, from, to } of [...graph.values()].flat()) {
    if (connection.mode === 'car') continue;
    const places = sources.get(to.id) ?? new Map<string, Place>();
    sources.set(to.id, places.set(from.id, from));
  }
  comesFrom.set(graph, sources);
  return sources;
}

/** The fewest legs from each place to the end. It starts at the end and goes back leg by leg. */
function countLegsTo(graph: Graph, endId: string, maxLegs: number): Map<string, number> {
  const sources = getSources(graph);
  const legs = new Map([[endId, 0]]);
  let border = [endId];
  for (let count = 1; count < maxLegs && border.length > 0; count += 1) {
    border = border
      .flatMap((id) => [...(sources.get(id)?.keys() ?? [])])
      .filter((id) => !legs.has(id) && legs.set(id, count));
  }
  return legs;
}

/** Is there any way at all? This is much faster than a list of all routes. */
export function canReach(
  graph: Graph,
  startId: string,
  endId: string,
  maxLegs: number = CONFIG.maxLegs,
): boolean {
  const hasDirect = graph.get(startId)?.some(({ to }) => to.id === endId) ?? false;
  return hasDirect || countLegsTo(graph, endId, maxLegs + 1).has(startId);
}

/**
 * Every route from start to end, found with depth-first search.
 * It goes as deep as it can, notes the route, steps back and tries the next leg.
 */
export function listRoutes(
  graph: Graph,
  startId: string,
  endId: string,
  { maxLegs = CONFIG.maxLegs, maxKm = Infinity }: Limits = {},
): Route[] {
  const routes: Route[] = [];
  const path: Leg[] = [];
  const visited = new Set([startId]);

  // Two checks stop the search early: too few legs left to reach the end, or too many km.
  const legsToEnd = countLegsTo(graph, endId, maxLegs);
  const kmToEnd = new Map<string, number>();
  let end: Place | undefined;
  for (const legs of graph.values()) {
    end ??= legs.find(({ to }) => to.id === endId)?.to;
    if (end) break;
  }
  const kmLeftFrom = (place: Place) => {
    if (maxKm === Infinity || !end) return 0;
    const left = kmToEnd.get(place.id) ?? distanceKm(place, end);
    kmToEnd.set(place.id, left);
    return left;
  };

  // The search comes through the same city thousands of times, and most legs that leave a big city
  // can not lead to the end with the legs that are left. So the useful ones are picked once, for
  // each number of legs.
  const known = new Map<number, Map<string, Step[]>>();
  const stepsFrom = (placeId: string, legsLeft: number): Step[] => {
    const forLegs = known.get(legsLeft) ?? new Map<string, Step[]>();
    known.set(legsLeft, forLegs);
    const found = forLegs.get(placeId);
    if (found) return found;
    const steps: Step[] = [];
    for (const leg of graph.get(placeId) ?? []) {
      // A car goes door to door, so it must be the whole trip.
      const isWholeTrip = placeId === startId && leg.to.id === endId;
      if (leg.connection.mode === 'car' && !isWholeTrip) continue;
      if (1 + (legsToEnd.get(leg.to.id) ?? Infinity) > legsLeft) continue;
      const km = kmOf(leg);
      const kmLeft = kmLeftFrom(leg.to);
      if (km + kmLeft <= maxKm) steps.push({ leg, km, kmLeft });
    }
    forLegs.set(placeId, steps);
    return steps;
  };

  const explore = (placeId: string, kmSoFar: number) => {
    for (const step of stepsFrom(placeId, maxLegs - path.length)) {
      const { leg } = step;
      const km = kmSoFar + step.km;
      if (km + step.kmLeft > maxKm || visited.has(leg.to.id)) continue;

      path.push(leg);
      if (leg.to.id === endId) {
        routes.push([...path]);
      } else {
        visited.add(leg.to.id);
        explore(leg.to.id, km);
        visited.delete(leg.to.id);
      }
      path.pop();
    }
  };

  if (startId !== endId && maxLegs > 0) explore(startId, 0);
  return routes;
}

const longestKm = (start: Place, end: Place) =>
  CONFIG.detour.factor * distanceKm(start, end) + CONFIG.detour.extraKm;

/** Every route without a big detour. If all of them have one, only the least indirect route. */
export function listSensibleRoutes(
  graph: Graph,
  start: Place,
  end: Place,
  maxLegs?: number,
): Route[] {
  // A little more, so that rounding never decides. dropDetours has the last word.
  const maxKm = longestKm(start, end) + 1;
  const sensible = dropDetours(listRoutes(graph, start.id, end.id, { maxLegs, maxKm }), start, end);
  if (sensible.length > 0) return sensible;
  return dropDetours(listRoutes(graph, start.id, end.id, { maxLegs }), start, end);
}

/** Remove routes that go far out of the way. If all of them do, keep the least indirect one. */
export function dropDetours(routes: readonly Route[], start: Place, end: Place): Route[] {
  const limit = longestKm(start, end);
  const measured = routes.map((route) => ({
    route,
    km: route.reduce((sum, leg) => sum + kmOf(leg), 0),
  }));
  const direct = measured.filter(({ km }) => km <= limit);
  if (direct.length > 0) return direct.map(({ route }) => route);

  const shortest = measured.reduce<(typeof measured)[number] | undefined>(
    (best, item) => (!best || item.km < best.km ? item : best),
    undefined,
  );
  return shortest ? [shortest.route] : [];
}
