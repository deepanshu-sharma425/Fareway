import { distanceKm } from '../engine/geo';
import type { Network, Place, PlaceTag } from '../engine/types';
import { AIRPORT_ROWS, CITY_ROWS, STATES } from './cities';
import { connections } from './connections';
import { copyFromHub, estimateConnections } from './estimates';
import type { StartCity } from './estimates';
import { places } from './places';

/** The places with their checked fares. A trip needs getNetwork, which knows its starting city. */
export const network: Network = { places, connections };

/** The cities that have checked fares. */
const HUBS = places.filter(({ roles }) => roles.includes('start'));
/** People this close to one of them leave from there. */
const HUB_KM = 60;

const placeById = new Map(places.map((place) => [place.id, place]));
const airportByCode = new Map(
  AIRPORT_ROWS.map(([code, city, , , rank]) => [code, { code, city, rank }]),
);

/** Every city in India where a trip can start, the largest first. */
export const CITIES: readonly StartCity[] = CITY_ROWS.map(
  ([id, name, state, lat, lon, altitudeM, airport, airportKm, stationKm]) => ({
    place: placeById.get(id) ?? {
      id,
      name,
      state: STATES[state],
      lat,
      lon,
      altitudeM,
      roles: ['start'],
      tags: [],
      hasRailway: stationKm <= 25,
      hasAirport: airportKm <= 60,
      bestMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      minDays: 1,
      dailyCost: { stay: 0, food: 0, localTravel: 0 },
      about: '',
    },
    airport: airportByCode.get(airport)!,
    airportKm,
    stationKm,
  }),
);
const cityById = new Map(CITIES.map((city) => [city.place.id, city]));

export const findCity = (id: unknown): Place | null =>
  (typeof id === 'string' && cityById.get(id)?.place) || null;

/** "Somewhere close" is not the same for Chennai and for Delhi. */
const CLOSE_KM = 500;
const MIN_CLOSE_PLACES = 3;
function tagClosePlaces(city: Place): Place[] {
  const byDistance = places
    .filter(({ id, roles }) => roles.includes('destination') && id !== city.id)
    .map((place) => ({ id: place.id, km: distanceKm(city, place) }))
    .sort((a, b) => a.km - b.km);
  const close = new Set(
    byDistance
      .filter(({ km }, index) => km <= CLOSE_KM || index < MIN_CLOSE_PLACES)
      .map(({ id }) => id),
  );
  return places.map((place) => {
    const tags = place.tags.filter((tag): tag is PlaceTag => tag !== 'weekend');
    return { ...place, tags: close.has(place.id) ? [...tags, 'weekend'] : tags };
  });
}

function makeNetwork(from: string): Network {
  const city = cityById.get(from);
  if (!city || HUBS.some(({ id }) => id === from)) return network;

  const hub = HUBS.find((item) => distanceKm(item, city.place) <= HUB_KM);
  const own = hub
    ? copyFromHub(city.place, hub, connections)
    : estimateConnections(city, places, connections);
  const all = tagClosePlaces(city.place);
  return {
    places: placeById.has(from) ? all : [...all, city.place],
    connections: [...connections, ...own],
    // These cities have a direct way to most places. A fourth leg makes the search ten times slower
    // and finds nothing better.
    maxLegs: hub ? undefined : 3,
  };
}

const networks = new Map<string, Network>();
/** The places and every connection for trips that start in this city. */
export function getNetwork(from: string): Network {
  const known = networks.get(from) ?? makeNetwork(from);
  networks.set(from, known);
  return known;
}

/** Only these cities have checked fares. The app says so on every other trip. */
export const hasCheckedFares = (from: string) => HUBS.some(({ id }) => id === from);
