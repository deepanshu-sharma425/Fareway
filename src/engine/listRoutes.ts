import { CONFIG } from './config';
import { distanceKm, routeDistanceKm } from './geo';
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

/**
 * Every route from start to end, found with depth-first search.
 * It goes as deep as it can, notes the route, steps back and tries the next leg.
 */
export function listRoutes(
  graph: Graph,
  startId: string,
  endId: string,
  maxLegs: number = CONFIG.maxLegs,
): Route[] {
  const routes: Route[] = [];
  const path: Leg[] = [];
  const visited = new Set([startId]);

  const explore = (placeId: string) => {
    for (const leg of graph.get(placeId) ?? []) {
      if (visited.has(leg.to.id)) continue;

      // A car goes door to door, so it must be the whole trip.
      const isWholeTrip = path.length === 0 && leg.to.id === endId;
      if (leg.connection.mode === 'car' && !isWholeTrip) continue;

      path.push(leg);
      if (leg.to.id === endId) {
        routes.push([...path]);
      } else if (path.length < maxLegs) {
        visited.add(leg.to.id);
        explore(leg.to.id);
        visited.delete(leg.to.id);
      }
      path.pop();
    }
  };

  if (startId !== endId && maxLegs > 0) explore(startId);
  return routes;
}

/** Remove routes that go far out of the way. If all of them do, keep the least indirect one. */
export function dropDetours(routes: readonly Route[], start: Place, end: Place): Route[] {
  const limit = CONFIG.detour.factor * distanceKm(start, end) + CONFIG.detour.extraKm;
  const measured = routes.map((route) => ({ route, km: routeDistanceKm(route) }));
  const direct = measured.filter(({ km }) => km <= limit);
  if (direct.length > 0) return direct.map(({ route }) => route);

  const shortest = measured.reduce<(typeof measured)[number] | undefined>(
    (best, item) => (!best || item.km < best.km ? item : best),
    undefined,
  );
  return shortest ? [shortest.route] : [];
}
