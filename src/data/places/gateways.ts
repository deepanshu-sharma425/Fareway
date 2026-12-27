import type { Place } from '../../engine/types';
import { CITY_ROWS, STATES } from '../cities';

type CityRow = (typeof CITY_ROWS)[number];

/** A city that is only a start or a change on the way, so nothing is known about a visit. */
export const toCity = (
  [id, name, state, lat, lon, altitudeM, , airportKm, stationKm]: CityRow,
  roles: Place['roles'],
): Place => ({
  id,
  name,
  state: STATES[state],
  lat,
  lon,
  altitudeM,
  roles,
  offers: {},
  hasRailway: stationKm <= 25,
  hasAirport: airportKm <= 60,
  bestMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  minDays: 1,
  fullDays: 1,
  effort: 1,
  dailyCost: { stay: 0, food: 0, localTravel: 0 },
  rooms: { mid: 0, expensive: 0 },
  about: '',
});

/** Cities where the train or the flight ends, and a bus or a taxi goes on to a place. */
const GATEWAYS = [
  // North
  'chandigarh',
  'jammu',
  'pathankot',
  'kalka',
  'dehradun',
  'kathgodam',
  'gorakhpur',
  'patna',
  // West and centre
  'ajmer',
  'abu-road',
  'kota',
  'rajkot',
  'veraval',
  'pune',
  'kudal',
  'indore',
  'bhopal',
  'piparia',
  'jhansi',
  'jabalpur',
  'nagpur',
  // South
  'bengaluru',
  'mangaluru',
  'kozhikode',
  'coimbatore',
  'chennai',
  'tiruchirappalli',
  'thiruvananthapuram',
  // East
  'bhubaneswar',
  'siliguri',
  'guwahati',
  'jorhat',
];

const rowById = new Map(CITY_ROWS.map((row) => [row[0], row]));

export const gateways: readonly Place[] = GATEWAYS.flatMap((id) => {
  const row = rowById.get(id);
  // Fares from Chandigarh are checked, so it is also one of the main starting cities.
  return row ? [toCity(row, id === 'chandigarh' ? ['start', 'change'] : ['change'])] : [];
});
