/**
 * npx tsx scripts/cities.ts <folder>. Makes src/data/cities.ts from three public lists.
 * Download these files into the folder first:
 *
 * cities15000.txt     https://download.geonames.org/export/dump/cities15000.zip (CC BY 4.0)
 * admin1.txt          https://download.geonames.org/export/dump/admin1CodesASCII.txt (CC BY 4.0)
 * airports.csv        https://davidmegginson.github.io/ourairports-data/airports.csv (public domain)
 * stations.json       https://raw.githubusercontent.com/datameet/railways/master/stations.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { places } from '../src/data/places';
import { distanceKm } from '../src/engine/geo';
import type { Spot } from '../src/engine/geo';

/** Airports with flights to many countries, and then the other busy ones in India. */
const WORLD_AIRPORTS = ['DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'CCU', 'COK', 'AMD'];
const BUSY_AIRPORTS = (
  'PNQ GOI GOX LKO GAU JAI BBI PAT IXC SXR TRV IDR NAG VNS CCJ IXB CJB IXR RPR ATQ VTZ BDQ IXJ BHO ' +
  'DED UDR JDH IXM IXA IMF STV TRZ VGA TIR IXE IXZ IXL CNN NMI'
).split(' ');
/** People go this much further for an airport with more flights. */
const EXTRA_KM_FOR_BUSY = 80;

/** Not cities: parts of one, and entries with a wrong number of people. */
const NOT_CITIES = ['Hanjishart', 'Rasapudipalem', 'Kanayannur', 'Raurkela Industrial Township'];
/** The list has some old spellings. */
const NAMES: Record<string, string> = {
  Abu: 'Mount Abu',
  Bahraigh: 'Bahraich',
  Baramula: 'Baramulla',
  Barakpur: 'Barrackpore',
  Barddhaman: 'Bardhaman',
  'Basirhat City': 'Basirhat',
  Chanda: 'Chandrapur',
  Darjiling: 'Darjeeling',
  Dhaulpur: 'Dholpur',
  Fyzabad: 'Ayodhya',
  'Khajuraho Group of Monuments': 'Khajuraho',
  'Gonda City': 'Gonda',
  Kotdwara: 'Kotdwar',
  Kulu: 'Kullu',
  Lonavla: 'Lonavala',
  Madgaon: 'Margao',
  Mahesana: 'Mehsana',
  'Maler Kotla': 'Malerkotla',
  Medinipur: 'Midnapore',
  Morvi: 'Morbi',
  Mothihari: 'Motihari',
  Murwara: 'Katni',
  Nimach: 'Neemuch',
  Panjim: 'Panaji',
  'Raj-Nandgaon': 'Rajnandgaon',
  Robertsonpet: 'Kolar Gold Fields',
  Saugor: 'Sagar',
  Sholapur: 'Solapur',
  Thanesar: 'Kurukshetra',
  Thenali: 'Tenali',
};

/** Airports whose town has no name in the list, or a name that few people use. */
const AIRPORT_TOWNS: Record<string, string> = {
  CCJ: 'Kozhikode',
  DEL: 'Delhi',
  GOI: 'Goa',
  GOX: 'Goa',
  KJB: 'Kurnool',
  SAG: 'Shirdi',
  SDW: 'Sindhudurg',
  TCR: 'Thoothukudi',
  TEZ: 'Tezpur',
};

const folder = process.argv[2];
if (!folder) throw new Error('Say in which folder the downloads are');
const read = (name: string) => readFileSync(join(folder, name), 'utf8');

function nearest<T extends Spot>(spots: readonly T[], from: Spot) {
  return spots
    .map((spot) => ({ spot, km: distanceKm(from, spot) }))
    .reduce((best, item) => (item.km < best.km ? item : best));
}

/** Splits one line of a CSV file, where a text in quotes can hold commas. */
const cells = (line: string) =>
  [...line.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map(([, cell]) =>
    cell.replace(/^"|"$/g, '').replace(/""/g, '"'),
  );
const [head, ...lines] = read('airports.csv').trim().split('\n').map(cells);
const airports = lines
  .map((line) => Object.fromEntries(head.map((name, index) => [name, line[index]])))
  .filter((row) => row.iso_country === 'IN' && row.scheduled_service === 'yes')
  .map((row) => ({
    code: row.iata_code,
    city: AIRPORT_TOWNS[row.iata_code] ?? row.municipality.split(/[,(/]/)[0].trim(),
    rank: WORLD_AIRPORTS.includes(row.iata_code)
      ? 2
      : BUSY_AIRPORTS.includes(row.iata_code)
        ? 1
        : 0,
    lat: Number(row.latitude_deg),
    lon: Number(row.longitude_deg),
  }))
  .filter(({ code }) => /^[A-Z]{3}$/.test(code))
  .sort((a, b) => a.code.localeCompare(b.code));

interface Station {
  geometry: { coordinates: [number, number] } | null;
}
const stations = (JSON.parse(read('stations.json')) as { features: Station[] }).features.flatMap(
  ({ geometry }) =>
    geometry ? [{ lat: geometry.coordinates[1], lon: geometry.coordinates[0] }] : [],
);

const stateNames = new Map(
  read('admin1.txt')
    .split('\n')
    .map((line) => line.split('\t'))
    .map(([code, , name]) => [code, name]),
);

const slug = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

/** The airport that people use: the nearest one, or a busier one a little further away. */
function airportFor(spot: Spot) {
  const any = nearest(airports, spot);
  const busy = nearest(
    airports.filter(({ rank }) => rank > 0),
    spot,
  );
  return busy.km <= any.km + EXTRA_KM_FOR_BUSY ? busy : any;
}

interface City extends Spot {
  name: string;
  state: string;
  altitudeM: number;
}

const listed: City[] = read('cities15000.txt')
  .split('\n')
  .map((line) => line.split('\t'))
  .filter((row) => row[8] === 'IN')
  // PPLX is a part of a city, such as a district of Mumbai. Navi Mumbai is a city of its own.
  .filter((row) => row[7] !== 'PPLX' || row[2] === 'Navi Mumbai')
  .filter((row) => !NOT_CITIES.includes(row[2]))
  .sort((a, b) => Number(b[14]) - Number(a[14]))
  .map((row) => ({
    name: NAMES[row[2]] ?? row[2],
    state: stateNames.get(`IN.${row[10]}`) ?? '',
    lat: Number(row[4]),
    lon: Number(row[5]),
    altitudeM: Number(row[16]),
  }))
  // Delhi is one city here. Ladakh has only Leh, which is one of our places.
  .filter(({ name, state }) => (state === 'Delhi' ? name === 'Delhi' : state !== 'Ladakh'))
  .filter(
    (city, index, all) =>
      all.findIndex(({ name, state }) => name === city.name && state === city.state) === index,
  );

const ours = places.filter(({ entry }) => !entry);
const isOurs = (city: City) =>
  ours.find((place) => place.name === city.name && distanceKm(place, city) < 40);
const missing = ours.filter((place) => !listed.some((city) => isOurs(city) === place));

const usedIds = new Set(places.map(({ id }) => id));
/** "pune", or "aurangabad-bihar" when a larger city has the name already. */
function idFor(city: City): string {
  const short = slug(city.name);
  const id = usedIds.has(short) ? `${short}-${slug(city.state)}` : short;
  if (usedIds.has(id)) throw new Error(`Two cities are called ${id}`);
  usedIds.add(id);
  return id;
}

const cities = [...listed, ...missing].map((city) => {
  const { spot: airport, km } = airportFor(city);
  return {
    ...city,
    id: isOurs(city)?.id ?? idFor(city),
    airport: airport.code,
    airportKm: Math.round(km),
    stationKm: Math.round(nearest(stations, city).km),
  };
});

const states = [...new Set(cities.map(({ state }) => state))].sort();
const round = (value: number) => Math.round(value * 100) / 100;
const text = `/** Made by scripts/cities.ts. Do not edit it by hand. */

/**
 * Airports in India with scheduled flights: code, city, latitude, longitude, and 2 for flights to
 * many countries, 1 for other busy ones, 0 for small ones.
 */
export const AIRPORT_ROWS: readonly [string, string, number, number, 0 | 1 | 2][] = ${JSON.stringify(
  airports.map(({ code, city, lat, lon, rank }) => [code, city, round(lat), round(lon), rank]),
)};

export const STATES: readonly string[] = ${JSON.stringify(states)};

/**
 * Where a trip can start, the largest city first: id, name, state, latitude, longitude, altitude in
 * metres, airport, km to the airport, km to the nearest station.
 */
// prettier-ignore
export const CITY_ROWS: readonly (readonly [string, string, number, number, number, number, string, number, number])[] = [
${cities
  .map((city) =>
    JSON.stringify([
      city.id,
      city.name,
      states.indexOf(city.state),
      round(city.lat),
      round(city.lon),
      city.altitudeM,
      city.airport,
      city.airportKm,
      city.stationKm,
    ]),
  )
  .join(',\n')},
];
`;
writeFileSync(resolve(__dirname, '../src/data/cities.ts'), text);
console.log(`${cities.length} cities, ${airports.length} airports, ${stations.length} stations`);
