import type { Graph } from './listRoutes';
import { pricePerPerson } from './totals';
import type { Leg, Route } from './types';

const averagePrice = (leg: Leg, travellers: number) => {
  const { min, max } = pricePerPerson(leg, travellers);
  return (min + max) / 2;
};

/**
 * Cheapest ticket price with Dijkstra's algorithm, to double-check the full list.
 * It always settles the cheapest unsettled place next, so it never has to list every route.
 */
export function cheapestTicket(
  graph: Graph,
  startId: string,
  endId: string,
  travellers: number,
): { price: number; route: Route } | null {
  const best = new Map<string, { price: number; route: Leg[] }>([
    [startId, { price: 0, route: [] }],
  ]);
  const settled = new Set<string>();

  for (;;) {
    let current: string | undefined;
    for (const [placeId, { price }] of best) {
      if (settled.has(placeId)) continue;
      if (current === undefined || price < best.get(current)!.price) current = placeId;
    }
    if (current === undefined) break;
    settled.add(current);

    const soFar = best.get(current)!;
    if (current === endId) break;

    for (const leg of graph.get(current) ?? []) {
      if (leg.connection.mode === 'car') continue; // compared below
      const price = soFar.price + averagePrice(leg, travellers);
      const known = best.get(leg.to.id);
      if (!known || price < known.price) {
        best.set(leg.to.id, { price, route: [...soFar.route, leg] });
      }
    }
  }

  // A car never joins other legs, so it can only win as the whole trip.
  let result = best.get(endId) ?? null;
  for (const leg of graph.get(startId) ?? []) {
    if (leg.connection.mode !== 'car' || leg.to.id !== endId) continue;
    const price = averagePrice(leg, travellers);
    if (!result || price < result.price) result = { price, route: [leg] };
  }
  return result;
}
