import { CONFIG } from './config';
import { buildGraph, dropDetours, listRoutes, statusInMonth } from './listRoutes';
import { getCons, getPros } from './prosCons';
import type { Winners } from './prosCons';
import { dropClearlyWorse, dropLookalikes, rankRoutes } from './rank';
import type { Candidate } from './rank';
import { getTotals } from './totals';
import { getTrainMessage } from './trainMessage';
import type {
  Filter,
  Network,
  NotSuggested,
  Place,
  RankedRoute,
  RouteTag,
  TripQuery,
  TripResult,
} from './types';

export function findPlace(network: Network, id: string): Place {
  const place = network.places.find((item) => item.id === id);
  if (!place) throw new Error(`Unknown place: ${id}`);
  return place;
}

/** Every route without a big detour, over any season. */
function findRoutes(network: Network, query: TripQuery): Candidate[] {
  const start = findPlace(network, query.from);
  const end = findPlace(network, query.to);
  const routes = listRoutes(buildGraph(network.places, network.connections), start.id, end.id);
  return dropDetours(routes, start, end).map((legs) => ({
    legs,
    totals: getTotals(legs, query.travellers),
  }));
}

/** Every sensible route that is open and safe in this month. */
export function findCandidates(network: Network, query: TripQuery): Candidate[] {
  const connections = network.connections.filter((c) => statusInMonth(c, query.month) === 'open');
  return findRoutes({ ...network, connections }, query);
}

/** Closed or risky connections on routes that we would show in a better month. */
function findNotSuggested(network: Network, query: TripQuery): NotSuggested[] {
  const { month } = query;
  const blocked = new Map<string, NotSuggested>();

  for (const leg of dropClearlyWorse(findRoutes(network, query)).flatMap(({ legs }) => legs)) {
    const status = statusInMonth(leg.connection, month);
    if (status === 'open') continue;

    const { label, closedReason: reason = 'Not running this month' } = leg.connection;
    const key = [...[leg.from.id, leg.to.id].sort(), status, reason].join('|');
    const known = blocked.get(key) ?? { from: leg.from, to: leg.to, labels: [], status, reason };
    if (known.labels.includes(label)) continue;
    blocked.set(key, { ...known, labels: [...known.labels, label] });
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
  const winners = candidates.length > 0 ? findWinners(candidates) : undefined;

  const worthShowing = dropClearlyWorse(candidates);
  const topFor = (filter: Filter): RankedRoute[] => {
    if (!winners) return [];
    return dropLookalikes(rankRoutes(worthShowing, filter))
      .slice(0, CONFIG.topRoutes)
      .map((route) => ({
        ...route,
        tags: getTags(route, winners),
        pros: getPros(route, winners),
        cons: getCons(route, winners, candidates.length, month, travellers),
      }));
  };

  return {
    trainMessage: getTrainMessage(
      candidates.map(({ legs }) => legs),
      worthShowing.map(({ legs }) => legs),
      start,
      end,
    ),
    top: { price: topFor('price'), comfort: topFor('comfort'), mix: topFor('mix') },
    notSuggested: findNotSuggested(network, query),
    routeCount: candidates.length,
  };
}

/** The way back is its own search: you may go by train and come back by flight. */
export function searchReturn(network: Network, query: TripQuery): TripResult {
  return searchTrip(network, { ...query, from: query.to, to: query.from });
}
