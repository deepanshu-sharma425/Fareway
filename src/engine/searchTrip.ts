import { CONFIG } from './config';
import { buildGraph, dropDetours, listRoutes, statusInMonth } from './listRoutes';
import { getCons, getPros } from './prosCons';
import type { Winners } from './prosCons';
import { dropLookalikes, rankRoutes } from './rank';
import type { Candidate } from './rank';
import { getTotals } from './totals';
import { getTrainMessage } from './trainMessage';
import type {
  Filter,
  Month,
  Network,
  NotSuggested,
  Place,
  RankedRoute,
  Route,
  RouteTag,
  TripQuery,
  TripResult,
} from './types';

export function findPlace(network: Network, id: string): Place {
  const place = network.places.find((item) => item.id === id);
  if (!place) throw new Error(`Unknown place: ${id}`);
  return place;
}

/** Every sensible route that is open and safe in this month. */
export function findCandidates(network: Network, query: TripQuery): Candidate[] {
  const start = findPlace(network, query.from);
  const end = findPlace(network, query.to);
  const open = network.connections.filter((c) => statusInMonth(c, query.month) === 'open');
  const routes = listRoutes(buildGraph(network.places, open), start.id, end.id);
  return dropDetours(routes, start, end).map((legs) => ({
    legs,
    totals: getTotals(legs, query.travellers),
  }));
}

/** Closed or risky connections that would have been part of a sensible route. */
function findNotSuggested(network: Network, start: Place, end: Place, month: Month) {
  const everyRoute = listRoutes(buildGraph(network.places, network.connections), start.id, end.id);
  const blocked = new Map<string, NotSuggested>();

  for (const leg of dropDetours(everyRoute, start, end).flat()) {
    const status = statusInMonth(leg.connection, month);
    if (status === 'open') continue;

    const key = [leg.from.id, leg.to.id].sort().join('|');
    const known = blocked.get(key);
    if (known?.labels.includes(leg.connection.label)) continue;
    blocked.set(key, {
      from: known?.from ?? leg.from,
      to: known?.to ?? leg.to,
      labels: [...(known?.labels ?? []), leg.connection.label],
      status: known?.status === 'closed' ? 'closed' : status,
      reason: known?.reason ?? leg.connection.closedReason ?? 'Not running this month',
    });
  }
  return [...blocked.values()];
}

export function findWinners(routes: readonly Candidate[]): Winners {
  const byHours = [...routes].sort(
    (a, b) => a.totals.hours - b.totals.hours || a.totals.price - b.totals.price,
  );
  return {
    cheapest: rankRoutes(routes, 'price')[0],
    fastest: byHours[0],
    comfiest: rankRoutes(routes, 'comfort')[0],
  };
}

function getTags(route: Candidate, winners: Winners): RouteTag[] {
  const tags: RouteTag[] = [];
  if (route === winners.cheapest) tags.push('Cheapest');
  if (route === winners.fastest) tags.push('Fastest');
  if (route === winners.comfiest) tags.push('Most comfortable');
  return tags;
}

/** The main function: from a search to the top 3 routes for each filter. */
export function searchTrip(network: Network, query: TripQuery): TripResult {
  const { month, travellers } = query;
  if (!Number.isInteger(travellers) || travellers < 1) {
    throw new Error('Travellers must be a whole number, 1 or more');
  }
  const start = findPlace(network, query.from);
  const end = findPlace(network, query.to);

  const candidates = findCandidates(network, query);
  const routes: Route[] = candidates.map(({ legs }) => legs);
  const winners = candidates.length > 0 ? findWinners(candidates) : undefined;

  const topFor = (filter: Filter): RankedRoute[] => {
    if (!winners) return [];
    return dropLookalikes(rankRoutes(candidates, filter))
      .slice(0, CONFIG.topRoutes)
      .map((route) => ({
        ...route,
        tags: getTags(route, winners),
        pros: getPros(route, winners),
        cons: getCons(route, winners, candidates.length, month, travellers),
      }));
  };

  return {
    trainMessage: getTrainMessage(routes, start, end),
    top: { price: topFor('price'), comfort: topFor('comfort'), mix: topFor('mix') },
    notSuggested: findNotSuggested(network, start, end, month),
    routeCount: candidates.length,
  };
}

/** The way back is its own search: you may go by train and come back by flight. */
export function searchReturn(network: Network, query: TripQuery): TripResult {
  return searchTrip(network, { ...query, from: query.to, to: query.from });
}
