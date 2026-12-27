import type { Connection } from '../engine/types';
import { connect } from './connections';
import type { Season } from './connections';

/**
 * Many places have no big station and no airport. Here are the roads from the nearest ones. The
 * distances were checked against OpenStreetMap on 27 December 2026. The hours are for a bus with its
 * stops, and the fares are worked out from the distance, at what buses and taxis usually ask for.
 */

const months = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index) as Season['openMonths'];

const RAINS: Season = {
  openMonths: months(1, 12),
  riskyMonths: [7, 8],
  closedReason: 'Landslides often block this mountain road in the rains',
};
const RAINS_AND_SNOW: Season = {
  openMonths: months(1, 12),
  riskyMonths: [1, 2, 7, 8],
  closedReason: 'Snow in winter and landslides in the rains often block this mountain road',
};
/** Both temples are closed in winter. */
const BADRINATH: Season = {
  openMonths: months(5, 11),
  riskyMonths: [7, 8, 11],
  closedReason: 'The temple is closed in winter, and landslides block the road in the rains',
};
const KEDARNATH: Season = {
  openMonths: months(5, 10),
  riskyMonths: [7, 8],
  closedReason: 'The temple is closed in winter, and landslides block the road in the rains',
};
const KUNZUM_PASS: Season = {
  openMonths: months(6, 10),
  riskyMonths: [10],
  closedReason: 'Snow closes the Kunzum Pass on the road from Manali in winter',
  highestPointM: 4551,
};
const KINNAUR_ROAD: Season = {
  openMonths: months(1, 12),
  riskyMonths: [12, 1, 2, 3, 7, 8],
  closedReason: 'Snow in winter and landslides in the rains often block the road through Kinnaur',
};
const FERRY: Season = {
  openMonths: months(1, 12),
  riskyMonths: [6, 7, 8, 9],
  closedReason: 'Floods can stop the ferries in the rains',
};

type Vehicle = 'bus' | 'shared' | 'taxi';

interface Options {
  /** The usual is a bus and a private taxi. */
  by?: readonly Vehicle[];
  season?: Season;
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/** Hours are from door to door by bus. A car is faster. */
function road(from: string, to: string, km: number, hours: number, options: Options = {}) {
  const { by = ['bus', 'taxi'], season } = options;
  const estimate = `about ${km} km of road, at the usual fares for buses and taxis`;
  const price = (min: number, max: number): [number, number] => [
    roundTo(min, 10),
    roundTo(max, 10),
  ];
  const ways: Record<Vehicle, () => Connection> = {
    bus: () =>
      connect('bus', from, to, {
        label: 'Ordinary bus',
        price: price(20 + 1.3 * km, 40 + 2.2 * km),
        hours,
        comfort: 1,
        season,
        estimate,
      }),
    shared: () =>
      connect('taxi', from, to, {
        label: 'Shared taxi',
        price: price(60 + 2.6 * km, 100 + 4.2 * km),
        hours: roundTo(hours * 0.92, 0.25),
        comfort: 2,
        season,
        estimate,
      }),
    taxi: () =>
      connect('taxi', from, to, {
        label: 'Private taxi',
        price: price(500 + 20 * km, 800 + 28 * km),
        hours: roundTo((hours - 0.5) * 0.87 + 0.25, 0.25),
        comfort: 4,
        seats: 4,
        season,
        estimate,
      }),
  };
  return by.map((vehicle) => ways[vehicle]());
}

const HILLS = ['shared', 'taxi'] as const;

/** Trains and AC buses from a big airport to a place that has no airport of its own. */
const ride = (
  mode: 'train' | 'bus',
  from: string,
  to: string,
  label: string,
  price: [number, number],
  hours: number,
  comfort: Connection['comfort'],
  overnight = false,
) =>
  connect(mode, from, to, {
    label,
    price,
    hours,
    comfort,
    overnight,
    estimate: 'the usual fares for this distance',
  });

const roads: readonly Connection[] = [
  // ---------- Himachal Pradesh ----------
  road('manali', 'spiti', 182, 11, { by: ['bus', 'shared', 'taxi'], season: KUNZUM_PASS }),
  road('shimla', 'spiti', 420, 19, { season: KINNAUR_ROAD }),
  ride('bus', 'delhi', 'kasol', 'AC Volvo bus and a taxi', [1000, 1800], 12.5, 3, true),
  ride('bus', 'delhi', 'tirthan', 'AC Volvo bus and a taxi', [1100, 2000], 12.5, 3, true),
  ride('bus', 'delhi', 'bir', 'AC Volvo bus', [900, 1600], 12.5, 3, true),
  ride('bus', 'delhi', 'dalhousie', 'AC Volvo bus', [1000, 1700], 13, 3, true),
  road('manali', 'kasol', 80, 3),
  road('manali', 'tirthan', 99, 3.75),
  road('dharamshala', 'bir', 67, 2.75),
  road('pathankot', 'bir', 142, 5),
  road('pathankot', 'dalhousie', 88, 3.5),
  road('dharamshala', 'dalhousie', 122, 4.75),
  road('kalka', 'kasauli', 35, 1.5),
  road('chandigarh', 'kasauli', 60, 2.5),

  // ---------- Jammu and Kashmir ----------
  road('srinagar', 'gulmarg', 51, 2, { by: HILLS }),
  road('srinagar', 'pahalgam', 90, 3, { by: HILLS }),
  road('jammu', 'katra', 48, 1.75),

  // ---------- Uttarakhand ----------
  road('rishikesh', 'auli', 265, 11, { by: ['bus', 'shared', 'taxi'], season: RAINS }),
  road('rishikesh', 'badrinath', 297, 11.5, { season: BADRINATH }),
  road('rishikesh', 'chopta', 205, 8, { by: HILLS, season: RAINS_AND_SNOW }),
  connect('bus', 'rishikesh', 'kedarnath', {
    label: 'Bus and a 16 km walk',
    price: [450, 900],
    hours: 16,
    comfort: 1,
    season: KEDARNATH,
    estimate: 'about 210 km of road to Gaurikund, and 8 hours for the walk up',
  }),
  connect('taxi', 'rishikesh', 'kedarnath', {
    label: 'Private taxi and a 16 km walk',
    price: [4700, 6700],
    hours: 14.5,
    comfort: 2,
    seats: 4,
    season: KEDARNATH,
    estimate: 'about 210 km of road to Gaurikund, and 8 hours for the walk up',
  }),
  road('kathgodam', 'munsiyari', 277, 11.5, { by: HILLS, season: RAINS_AND_SNOW }),
  road('kathgodam', 'corbett', 62, 2),
  ride('bus', 'delhi', 'corbett', 'AC bus', [500, 1000], 6.5, 3),
  road('dehradun', 'rishikesh', 45, 1.5),
  road('dehradun', 'haridwar', 54, 1.75),

  // ---------- The plains ----------
  ride('train', 'delhi', 'agra', 'Sleeper class train', [170, 260], 4.5, 2),
  ride('train', 'delhi', 'agra', 'AC chair car train', [500, 850], 3.5, 4),
  ride('bus', 'delhi', 'agra', 'AC bus', [350, 800], 4.75, 3),
  ride('train', 'delhi', 'mathura', 'Sleeper class train', [150, 230], 3.75, 2),
  ride('train', 'delhi', 'mathura', 'AC chair car train', [400, 700], 3, 4),
  ride('bus', 'delhi', 'mathura', 'AC bus', [280, 600], 4, 3),
  road('agra', 'mathura', 60, 1.75),
  road('lucknow', 'ayodhya', 135, 3.5),
  road('patna', 'bodh-gaya', 116, 3.5),

  // ---------- Rajasthan ----------
  road('ajmer', 'pushkar', 16, 0.75),
  road('abu-road', 'mount-abu', 28, 1.25),
  road('udaipur', 'mount-abu', 162, 4),
  road('kota', 'bundi', 41, 1.25),
  road('jaipur', 'pushkar', 145, 3.5),
  road('jaipur', 'bundi', 215, 5),
  road('jaipur', 'ranthambore', 165, 4),
  ride('train', 'jaipur', 'ranthambore', 'AC chair car train', [350, 600], 3, 4),
  road('jodhpur', 'jaisalmer', 285, 6),

  // ---------- Gujarat and Diu ----------
  road('veraval', 'gir', 41, 1.25),
  road('rajkot', 'gir', 160, 4.25),
  road('veraval', 'diu', 88, 2.25),
  road('rajkot', 'diu', 235, 5.5),
  road('rajkot', 'dwarka', 227, 4.75),

  // ---------- Maharashtra ----------
  road('pune', 'mahabaleshwar', 121, 3.5),
  road('pune', 'lonavala', 65, 1.75),
  road('mumbai', 'lonavala', 84, 2.25),
  road('kudal', 'tarkarli', 35, 1.25),
  road('goa', 'tarkarli', 125, 3.75, { by: ['taxi'] }),
  road('aurangabad', 'shirdi', 107, 2.75),

  // ---------- Madhya Pradesh ----------
  road('indore', 'ujjain', 55, 1.5),
  ride('train', 'delhi', 'jhansi', 'Sleeper class train', [240, 330], 7.5, 2),
  ride('train', 'delhi', 'jhansi', 'AC chair car train', [800, 1300], 6, 4),
  road('jhansi', 'orchha', 17, 0.75),
  road('jhansi', 'khajuraho', 175, 5),
  road('piparia', 'pachmarhi', 54, 2),
  road('bhopal', 'pachmarhi', 210, 5.5),
  road('jabalpur', 'kanha', 160, 4.75),
  road('nagpur', 'kanha', 260, 6.5),
  road('nagpur', 'pachmarhi', 230, 6),

  // ---------- Karnataka ----------
  road('bengaluru', 'mysuru', 143, 3.25),
  road('bengaluru', 'coorg', 253, 6.25),
  road('bengaluru', 'chikmagalur', 240, 5.5),
  road('mysuru', 'coorg', 118, 3.25),
  road('mangaluru', 'coorg', 138, 4),
  road('mangaluru', 'chikmagalur', 152, 4.5),
  road('goa', 'gokarna', 135, 4, { by: ['taxi'] }),
  ride('train', 'bengaluru', 'hampi', 'Sleeper class train', [250, 340], 10.5, 2, true),
  ride('train', 'bengaluru', 'hampi', '3AC sleeper train', [650, 900], 10.5, 4, true),
  ride('bus', 'bengaluru', 'hampi', 'AC sleeper bus', [700, 1500], 8, 3, true),
  ride('bus', 'hyderabad', 'hampi', 'AC sleeper bus', [700, 1500], 9, 3, true),
  ride('train', 'goa', 'hampi', 'Sleeper class train', [220, 320], 8.5, 2),

  // ---------- Kerala ----------
  road('kochi', 'munnar', 126, 4.75),
  road('kochi', 'alappuzha', 55, 1.75),
  road('kochi', 'thekkady', 156, 5.25),
  road('madurai', 'thekkady', 140, 4.25),
  road('madurai', 'munnar', 155, 5.5),
  road('kozhikode', 'wayanad', 75, 2.75),
  road('mysuru', 'wayanad', 135, 4),

  // ---------- Tamil Nadu and the towns near Chennai ----------
  road('coimbatore', 'ooty', 90, 3.5),
  road('mysuru', 'ooty', 125, 4.25),
  road('coimbatore', 'kodaikanal', 168, 5.75),
  road('madurai', 'kodaikanal', 118, 4),
  road('madurai', 'rameswaram', 173, 4),
  road('chennai', 'puducherry', 151, 3.75),
  road('chennai', 'mahabalipuram', 58, 2),
  road('chennai', 'tirupati', 138, 3.75),
  road('tiruchirappalli', 'thanjavur', 57, 1.5),
  road('thiruvananthapuram', 'kanniyakumari', 89, 2.5),

  // ---------- Bengal and Sikkim ----------
  road('siliguri', 'darjeeling', 69, 3.25, { by: HILLS }),
  road('siliguri', 'gangtok', 115, 4.75, { by: HILLS, season: RAINS }),
  road('siliguri', 'pelling', 130, 5.75, { by: HILLS, season: RAINS }),
  road('gangtok', 'pelling', 116, 5.25, { by: HILLS, season: RAINS }),
  road('gangtok', 'darjeeling', 99, 4.25, { by: HILLS, season: RAINS }),
  road('kolkata', 'digha', 182, 4.75),
  connect('bus', 'kolkata', 'sundarbans', {
    label: 'Bus and boat',
    price: [300, 700],
    hours: 5,
    comfort: 2,
    estimate: 'about 95 km of road to Godkhali, and then a boat',
  }),

  // ---------- The north-east ----------
  road('guwahati', 'shillong', 99, 3.25, { by: HILLS }),
  road('guwahati', 'kaziranga', 210, 5),
  road('guwahati', 'tawang', 435, 16, {
    by: HILLS,
    season: {
      ...RAINS_AND_SNOW,
      closedReason: 'Snow in winter and landslides in the rains can block the road to Tawang',
      highestPointM: 4170,
    },
  }),
  road('jorhat', 'kaziranga', 90, 2.75),
  connect('bus', 'jorhat', 'majuli', {
    label: 'Bus and ferry',
    price: [100, 200],
    hours: 2.75,
    comfort: 2,
    season: FERRY,
    estimate: 'about 14 km to the ferry at Nimati, and an hour on the river',
  }),

  // ---------- Nepal and Bhutan by road ----------
  connect('bus', 'gorakhpur', 'pokhara', {
    label: 'Buses over the border at Sunauli',
    price: [1000, 1500],
    hours: 11,
    comfort: 1,
    estimate: 'about 280 km of road in two buses',
  }),
  connect('bus', 'gorakhpur', 'kathmandu', {
    label: 'Buses over the border at Sunauli',
    price: [1100, 1600],
    hours: 12.5,
    comfort: 1,
    estimate: 'about 345 km of road in two buses',
  }),
  connect('bus', 'kathmandu', 'pokhara', {
    label: 'Tourist bus',
    price: [600, 1200],
    hours: 8,
    comfort: 3,
    estimate: 'about 200 km of road, at the usual fares of the tourist buses',
  }),
  connect('taxi', 'siliguri', 'bhutan', {
    label: 'Shared taxis over the border at Phuentsholing',
    price: [1200, 2200],
    hours: 11,
    comfort: 2,
    estimate: 'about 290 km of road in two or three shared taxis',
  }),
].flat();

export const lastMile = roads.map((item): Connection => ({ ...item, fromDistance: true }));
