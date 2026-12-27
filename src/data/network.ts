import { distanceKm } from '../engine/geo';
import type { Connection, Network, Place } from '../engine/types';
import { AIRPORT_ROWS, CITY_ROWS } from './cities';
import { connections as checked } from './connections';
import { copyFromHub, estimateConnections } from './estimates';
import type { StartCity } from './estimates';
import { lastMile } from './lastMile';
import { places } from './places';
import { toCity } from './places/gateways';

const known: readonly Connection[] = [...checked, ...lastMile];

/** The places with the ways that are known. A trip needs getNetwork, which knows its start. */
export const network: Network = { places, connections: known };

/** The cities that have checked fares. */
const HUBS = places.filter(({ roles }) => roles.includes('start'));
/** People this close to one of them leave from there. */
const HUB_KM = 60;

const placeById = new Map(places.map((place) => [place.id, place]));
const airportByCode = new Map(
  AIRPORT_ROWS.map(([code, city, , , rank]) => [code, { code, city, rank }]),
);

/** Every city in India where a trip can start, the largest first. */
export const CITIES: readonly StartCity[] = CITY_ROWS.map((row) => {
  const [id, , , , , , airport, airportKm, stationKm] = row;
  return {
    place: placeById.get(id) ?? toCity(row, ['start']),
    airport: airportByCode.get(airport)!,
    airportKm,
    stationKm,
  };
});
const cityById = new Map(CITIES.map((city) => [city.place.id, city]));

export const findCity = (id: unknown): Place | null =>
  (typeof id === 'string' && cityById.get(id)?.place) || null;

/** Nobody checked a fare to these places, not even from a city with checked fares. */
const touched = new Set(checked.flatMap(({ from, to }) => [from, to]));
const UNCHECKED = places.filter(({ id }) => !touched.has(id));

function makeNetwork(from: string): Network {
  const city = cityById.get(from);
  if (!city) return network;
  if (HUBS.some(({ id }) => id === from)) {
    return { places, connections: [...known, ...estimateConnections(city, UNCHECKED, known)] };
  }

  const hub = HUBS.find((item) => distanceKm(item, city.place) <= HUB_KM);
  const own = hub
    ? copyFromHub(city.place, hub, getNetwork(hub.id).connections)
    : estimateConnections(city, places, known);
  return {
    places: placeById.has(from) ? places : [...places, city.place],
    connections: [...known, ...own],
    // These cities have a direct way to most places. A fourth leg makes the search ten times slower
    // and finds nothing better.
    maxLegs: hub ? undefined : 3,
  };
}

const networks = new Map<string, Network>();
/** The places and every connection for trips that start in this city. */
export function getNetwork(from: string): Network {
  const made = networks.get(from) ?? makeNetwork(from);
  networks.set(from, made);
  return made;
}
