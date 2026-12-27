import { distanceKm } from '../engine/geo';
import type { Comfort, Connection, Mode, Month, Place } from '../engine/types';
import { JAMMU_SRINAGAR_ROAD } from './connections';

/**
 * Only some ways from Delhi, Jaipur and Chandigarh have checked fares. For everything else this file
 * works them out from the distance, with formulas fitted to those checked fares. The app always says
 * that they are estimates.
 */

export interface StartCity {
  place: Place;
  airport: {
    code: string;
    city: string;
    /** 2 for flights to many countries, 1 for other busy airports, 0 for small ones. */
    rank: 0 | 1 | 2;
  };
  airportKm: number;
  stationKm: number;
}

const MADE_ON = '2026-12-27';
const ALL_YEAR: Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/**
 * Airports in India, with the hours to add when few cities have a direct flight, or when the airport
 * is far from the place.
 */
const FLIGHTS: Record<string, number> = {
  delhi: 0,
  jaipur: 0,
  chandigarh: 0,
  srinagar: 1,
  jammu: 1,
  amritsar: 0,
  dehradun: 1,
  leh: 3,
  lucknow: 0,
  varanasi: 0,
  ayodhya: 1,
  gorakhpur: 2,
  udaipur: 0,
  jodhpur: 1,
  jaisalmer: 3,
  kutch: 2,
  rajkot: 2,
  diu: 3,
  mumbai: 0,
  pune: 0,
  aurangabad: 1,
  shirdi: 1,
  goa: 0,
  indore: 0,
  bhopal: 1,
  jabalpur: 2,
  nagpur: 0,
  khajuraho: 3,
  bengaluru: 0,
  mangaluru: 1,
  hyderabad: 0,
  tirupati: 1,
  visakhapatnam: 1,
  chennai: 0,
  coimbatore: 0,
  madurai: 1,
  tiruchirappalli: 2,
  kochi: 0,
  kozhikode: 1,
  thiruvananthapuram: 0,
  bhubaneswar: 0,
  kolkata: 0,
  patna: 0,
  'bodh-gaya': 2,
  siliguri: 0,
  guwahati: 0,
  jorhat: 3,
  'port-blair': 3,
};

/**
 * Fares to other countries follow the airlines more than the distance. Each number is the fare found
 * from Delhi, compared with the formula: cheap airlines fly to Phuket, and only two go to Bhutan.
 */
const FARES_ABROAD: Record<string, number> = {
  kathmandu: 0.75,
  bhutan: 1.5,
  colombo: 0.9,
  bangkok: 0.8,
  phuket: 0.7,
  'kuala-lumpur': 0.75,
  singapore: 0.7,
  'da-nang': 0.8,
  dubai: 1.1,
  almaty: 1.4,
  tbilisi: 0.9,
  mauritius: 0.9,
};

/** Stations with long-distance trains. Trains to small stations need a change at one of these. */
const STATIONS = [
  // North
  'delhi',
  'chandigarh',
  'jammu',
  'katra',
  'pathankot',
  'amritsar',
  'haridwar',
  'dehradun',
  'kathgodam',
  'corbett',
  'agra',
  'mathura',
  'lucknow',
  'ayodhya',
  'varanasi',
  'gorakhpur',
  // West and centre
  'jaipur',
  'ajmer',
  'ranthambore',
  'kota',
  'jodhpur',
  'jaisalmer',
  'udaipur',
  'abu-road',
  'kutch',
  'rajkot',
  'dwarka',
  'veraval',
  'mumbai',
  'pune',
  'lonavala',
  'shirdi',
  'aurangabad',
  'kudal',
  'goa',
  'indore',
  'ujjain',
  'bhopal',
  'piparia',
  'jabalpur',
  'nagpur',
  'jhansi',
  'khajuraho',
  // South
  'gokarna',
  'mangaluru',
  'hampi',
  'bengaluru',
  'mysuru',
  'hyderabad',
  'tirupati',
  'visakhapatnam',
  'chennai',
  'thanjavur',
  'tiruchirappalli',
  'madurai',
  'rameswaram',
  'kanniyakumari',
  'coimbatore',
  'kozhikode',
  'kochi',
  'alappuzha',
  'varkala',
  'thiruvananthapuram',
  // East
  'puri',
  'bhubaneswar',
  'kolkata',
  'patna',
  'bodh-gaya',
  'siliguri',
  'guwahati',
  'jorhat',
];
/**
 * Islands, and places behind closed passes or slow mountain roads. The distance says too little about
 * the way there, so only the roads and flights that we know lead to them.
 */
const NO_ROAD = [
  'port-blair',
  'leh',
  'spiti',
  'gulmarg',
  'pahalgam',
  'auli',
  'chopta',
  'munsiyari',
  'kedarnath',
  'badrinath',
  'darjeeling',
  'gangtok',
  'pelling',
  'tawang',
  'majuli',
  'sundarbans',
];

const MIN_FLIGHT_KM = 250;
const MAX_BUS_KM = 450;
const MAX_CAR_KM = 800;
const OVERNIGHT_KM = 300;

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const roundHours = (hours: number) => Math.round(hours * 2) / 2;
function roundPrice(price: number): number {
  const step = price < 500 ? 10 : price < 5000 ? 50 : 100;
  return Math.round(price / step) * step;
}

interface Details {
  label: string;
  price: [min: number, max: number];
  hours: number;
  comfort: Comfort;
  overnight?: boolean;
  seats?: number;
  mayNeedChange?: boolean;
}

/** Nothing here replaces a way that is known already. */
export function estimateConnections(
  start: StartCity,
  places: readonly Place[],
  known: readonly Connection[],
): Connection[] {
  const { place: city, airport, airportKm, stationKm } = start;
  const connections: Connection[] = [];

  const isKnown = (to: Place, mode: Mode) =>
    known.some(
      (item) =>
        item.mode === mode &&
        ((item.from === city.id && item.to === to.id) ||
          (item.to === city.id && item.from === to.id)),
    );

  function add(mode: Mode, to: Place, details: Details) {
    if (isKnown(to, mode)) return;
    const { label, price, hours, comfort, overnight = false, seats, mayNeedChange } = details;
    const isRoad = mode === 'bus' || mode === 'car';
    const crossesToKashmir = isRoad && inKashmir(city) !== inKashmir(to);
    connections.push({
      id: `${city.id}-${to.id}-${mode}-${slug(label)}`,
      from: city.id,
      to: to.id,
      mode,
      label,
      priceMin: roundPrice(price[0]),
      priceMax: roundPrice(price[1]),
      priceFor: seats ? 'vehicle' : 'person',
      seats,
      hours: roundHours(hours),
      comfort,
      overnight,
      openMonths: ALL_YEAR,
      riskyMonths: [],
      ...(crossesToKashmir && JAMMU_SRINAGAR_ROAD),
      mayNeedChange,
      fromDistance: true,
      source: 'Estimate: worked out from the distance.',
      lastChecked: MADE_ON,
      status: 'estimate',
    });
  }

  for (const to of places) {
    if (to.id === city.id) continue;
    const km = distanceKm(city, to);
    addFlight(to, km);
    if (!to.entry) {
      addTrains(to, km);
      addRoads(to, km);
    }
  }
  return connections;

  function addFlight(to: Place, km: number) {
    const hasFlights = to.entry ? to.hasAirport : to.id in FLIGHTS;
    if (km < MIN_FLIGHT_KM || !hasFlights) return;
    const isFar = airportKm > 45;
    const way = isFar ? { hours: airportKm / 45, min: airportKm * 4, max: airportKm * 12 } : NO_WAY;
    const label = isFar ? `Economy flight from ${airport.city}` : 'Economy flight';
    const comfort = 5;

    if (to.entry) {
      const change = [
        { hours: 6, min: 2500, max: 5000 },
        { hours: 4, min: 1500, max: 3000 },
        { hours: 0, min: 0, max: 0 },
      ][airport.rank];
      const level = FARES_ABROAD[to.id] ?? 1;
      add('flight', to, {
        label,
        price: [
          (9000 + 2 * km) * level + change.min + way.min,
          (14_000 + 2.9 * km) * level + change.max + way.max,
        ],
        hours: 5.5 + km / 750 + change.hours + way.hours,
        comfort,
        mayNeedChange: true,
      });
      return;
    }
    const change = airport.rank === 0 ? { hours: 3.5, min: 1000, max: 2000 } : NO_WAY;
    add('flight', to, {
      label,
      price: [3600 + 1.6 * km + change.min + way.min, 6000 + 2.7 * km + change.max + way.max],
      hours: 4.5 + km / 700 + Math.max(FLIGHTS[to.id], change.hours) + way.hours,
      comfort,
      mayNeedChange: change.hours > 0 || FLIGHTS[to.id] > 0,
    });
  }

  function addTrains(to: Place, km: number) {
    if (km < 60 || stationKm > 100 || !STATIONS.includes(to.id)) return;
    const way =
      stationKm > 15 ? { hours: stationKm / 35, min: stationKm * 2, max: stationKm * 6 } : NO_WAY;
    const between = (price: number, spread: number): [number, number] => [
      price * (1 - spread) + way.min,
      price * (1 + spread) + way.max,
    ];
    const hours = 2 + km / 45 + way.hours;

    if (km < OVERNIGHT_KM) {
      add('train', to, {
        label: 'AC chair car train',
        price: between(250 + 2.3 * km, 0.15),
        hours: 1 + km / 50 + way.hours,
        comfort: 4,
        mayNeedChange: true,
      });
    }
    const overnight = km >= OVERNIGHT_KM;
    add('train', to, {
      label: 'Sleeper class train',
      price: between(7.41 * km ** 0.633, 0.1),
      hours,
      comfort: 2,
      overnight,
      mayNeedChange: true,
    });
    if (overnight) {
      add('train', to, {
        label: '3AC sleeper train',
        price: between(Math.max(500, 11.9 * km ** 0.694), 0.1),
        hours,
        comfort: 4,
        overnight,
        mayNeedChange: true,
      });
    }
  }

  function addRoads(to: Place, km: number) {
    if (NO_ROAD.includes(city.id) || NO_ROAD.includes(to.id)) return;
    // Roads in the mountains are longer and slower.
    const isClimb = Math.abs(to.altitudeM - city.altitudeM) > 1000;
    const slow = isClimb ? 1.35 : 1;

    if (km <= MAX_BUS_KM) {
      add('bus', to, {
        label: 'Ordinary bus',
        price: [40 + 1.1 * km, 60 + 1.6 * km],
        hours: 0.5 + (km / 38) * slow,
        comfort: 1,
        overnight: km >= OVERNIGHT_KM,
      });
      if (km >= 100) {
        add('bus', to, {
          label: 'AC bus',
          price: [150 + 1.7 * km, 300 + 3.3 * km],
          hours: 0.5 + (km / 42) * slow,
          comfort: 3,
          overnight: km >= OVERNIGHT_KM,
        });
      }
    }
    // A car is always the whole trip, so it only goes to places that people visit.
    if (km <= MAX_CAR_KM && to.roles.includes('destination')) {
      const roadKm = km * (isClimb ? 1.6 : 1.3);
      add('car', to, {
        label: 'Own car',
        price: [roadKm * 9, roadKm * 13],
        hours: 0.5 + (roadKm / 55) * (isClimb ? 1.2 : 1),
        comfort: 3,
        seats: 4,
      });
    }
  }
}

const NO_WAY = { hours: 0, min: 0, max: 0 };

/** The valley behind the Jammu-Srinagar highway, which snow blocks in winter. */
const inKashmir = ({ state, altitudeM, lat }: Place) =>
  state === 'Jammu and Kashmir' && lat > 33.5 && altitudeM > 1400;

/**
 * Noida has no fares of its own, because people there leave from Delhi. So it gets every way from
 * Delhi, with the price and the time to reach Delhi on top.
 */
export function copyFromHub(city: Place, hub: Place, known: readonly Connection[]): Connection[] {
  const km = distanceKm(city, hub);
  const roadKm = km * 1.3;
  return known
    .filter(({ from, to }) => from === hub.id || to === hub.id)
    .map((item) => ({ item, other: item.from === hub.id ? item.to : item.from }))
    .filter(({ other }) => other !== city.id)
    .map(({ item, other }) => {
      const isCar = item.mode === 'car';
      const label = isCar ? item.label : `${item.label} from ${hub.name}`;
      const extra =
        item.priceFor === 'vehicle' ? [roadKm * 9, roadKm * 18] : [20 + 1.5 * km, 60 + 12 * km];
      return {
        ...item,
        id: `${city.id}-${other}-${item.mode}-${slug(label)}`,
        from: city.id,
        to: other,
        label,
        priceMin: roundPrice(item.priceMin + extra[0]),
        priceMax: roundPrice(item.priceMax + extra[1]),
        hours: roundHours(item.hours + 0.25 + km / 30),
        fromDistance: true,
        source: `Estimate: the fare from ${hub.name}, and about ${Math.round(roadKm)} km to get there.`,
        status: 'estimate' as const,
      };
    });
}
