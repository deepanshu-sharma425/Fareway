import { buildGraph, listRoutes } from '../listRoutes';
import type { Connection, Month, Network, Place, Route } from '../types';

/** A made-up network, so these tests never break when a real fare changes. */

export const ALL_YEAR: Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function place(id: string, overrides: Partial<Place> = {}): Place {
  return {
    id,
    name: id[0].toUpperCase() + id.slice(1),
    state: 'Teststate',
    lat: 28,
    lon: 77,
    altitudeM: 200,
    roles: ['destination'],
    offers: {},
    hasRailway: true,
    hasAirport: true,
    bestMonths: ALL_YEAR,
    minDays: 1,
    fullDays: 5,
    effort: 1,
    rooms: { mid: 2000, expensive: 6000 },
    dailyCost: { stay: 500, food: 300, localTravel: 200 },
    about: 'A made-up place.',
    ...overrides,
  };
}

export function connection(
  from: string,
  to: string,
  overrides: Partial<Connection> = {},
): Connection {
  const mode = overrides.mode ?? 'bus';
  return {
    id: `${from}-${to}-${mode}`,
    from,
    to,
    mode,
    label: `Test ${mode}`,
    priceMin: 100,
    priceMax: 100,
    priceFor: 'person',
    hours: 5,
    comfort: 3,
    overnight: false,
    openMonths: ALL_YEAR,
    riskyMonths: [],
    source: 'https://example.com',
    lastChecked: '2026-12-01',
    status: 'checked',
    ...overrides,
  };
}

/**
 *   city --- junction --- valley --- peak
 *     \__________________________/     |
 *      \________ (flight) ____________/
 *
 * 1 degree of latitude is about 111 km. "Peak" is high and has no station.
 */
export const places = [
  place('city', { lat: 28, roles: ['start'] }),
  place('junction', { lat: 30, altitudeM: 400, roles: ['change'] }),
  place('valley', { lat: 32, altitudeM: 1600 }),
  place('peak', {
    lat: 34,
    altitudeM: 3500,
    hasRailway: false,
    minDays: 3,
    offers: { mountain: [3, 'high white peaks'] },
  }),
];

export const connections = [
  connection('city', 'junction', { mode: 'train', priceMin: 300, priceMax: 500, comfort: 4 }),
  connection('junction', 'valley', { mode: 'train', priceMin: 400, priceMax: 600, comfort: 4 }),
  connection('city', 'valley', {
    mode: 'bus',
    priceMin: 900,
    priceMax: 1100,
    hours: 11,
    overnight: true,
  }),
  connection('valley', 'peak', {
    mode: 'bus',
    priceMin: 500,
    priceMax: 500,
    hours: 12,
    comfort: 1,
    openMonths: [5, 6, 7, 8, 9, 10],
    riskyMonths: [5],
    closedReason: 'Snow on the pass',
  }),
  connection('city', 'peak', { mode: 'flight', priceMin: 5000, priceMax: 9000, comfort: 5 }),
  connection('city', 'peak', {
    mode: 'car',
    priceMin: 8000,
    priceMax: 8000,
    priceFor: 'vehicle',
    seats: 4,
    hours: 20,
    comfort: 3,
    openMonths: [6, 7, 8, 9],
    closedReason: 'Snow on the pass',
  }),
];

export const network: Network = { places, connections };

/** Build a route from connections, in order. */
export function routeOf(steps: Connection[], allPlaces: Place[] = places): Route {
  const byId = new Map(allPlaces.map((item) => [item.id, item]));
  return steps.map((step) => ({
    connection: step,
    from: byId.get(step.from)!,
    to: byId.get(step.to)!,
  }));
}

export const routeNames = (routes: readonly Route[]) =>
  routes.map((route) =>
    route.reduce((text, leg) => `${text} >${leg.connection.mode}> ${leg.to.id}`, route[0].from.id),
  );

export const allRoutes = (from: string, to: string, maxLegs?: number, net: Network = network) =>
  listRoutes(buildGraph(net.places, net.connections), from, to, { maxLegs });
