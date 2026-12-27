import type { Comfort, Connection, Mode, Month } from '../engine/types';

/**
 * How to read this file
 *
 * hours   Door to door. It is the travel time from the source, plus my allowance for reaching
 *         the station and leaving it: flight +4 (abroad +5), train +1, bus +0.5.
 * price   The range found on the linked pages. Last-minute spikes are left out.
 * source  A link found in a web search on CHECKED_ON. Most links are booking sites, not official
 *         fare tables. "estimate" says why the number is not fully sourced.
 */
const CHECKED_ON = '2026-12-25';
const ALL_YEAR: Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export type Season = Pick<
  Connection,
  'openMonths' | 'riskyMonths' | 'closedReason' | 'highestPointM'
>;

/** BRO opened both lanes on 1 June 2026. It usually closes from late November. */
const MANALI_LEH_ROAD: Season = {
  openMonths: [5, 6, 7, 8, 9, 10, 11],
  riskyMonths: [5, 11],
  closedReason: 'Snow closes the high passes on the Manali-Leh road in winter',
  highestPointM: 5328,
};

/** In 2026 this bus ran from 26 May to 15 September. */
const HRTC_LEH_BUS: Season = {
  openMonths: [5, 6, 7, 8, 9],
  riskyMonths: [5, 9],
  closedReason: 'The HRTC bus on the Manali-Leh road runs only in summer',
  highestPointM: 5328,
};

const SRINAGAR_LEH_ROAD: Season = {
  openMonths: ALL_YEAR,
  riskyMonths: [11, 12, 1, 2, 3],
  closedReason: 'Snow at Zojila pass keeps closing the Srinagar-Leh road in winter',
  highestPointM: 4108,
};

export const JAMMU_SRINAGAR_ROAD: Season = {
  openMonths: ALL_YEAR,
  riskyMonths: [12, 1, 2],
  closedReason: 'Snow and landslides often block the Jammu-Srinagar highway in winter',
};

interface Details {
  label: string;
  price: [min: number, max: number];
  hours: number;
  comfort: Comfort;
  overnight?: boolean;
  /** Set this when the price is for the whole vehicle. */
  seats?: number;
  season?: Season;
  /** Links that give the price and the time. */
  source?: string;
  /** What is not fully sourced, and how the number was made. */
  estimate?: string;
}

export function connect(mode: Mode, from: string, to: string, details: Details): Connection {
  const { label, price, hours, comfort, overnight = false, seats, season } = details;
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return {
    id: `${from}-${to}-${mode}-${slug}`,
    from,
    to,
    mode,
    label,
    priceMin: price[0],
    priceMax: price[1],
    priceFor: seats ? 'vehicle' : 'person',
    seats,
    hours,
    comfort,
    overnight,
    openMonths: ALL_YEAR,
    riskyMonths: [],
    ...season,
    source: details.source ?? `Estimate: ${details.estimate}`,
    lastChecked: CHECKED_ON,
    status: details.source ? 'checked' : 'estimate',
  };
}

const flight = (from: string, to: string, price: [number, number], hours: number, source: string) =>
  connect('flight', from, to, { label: 'Economy flight', price, hours, comfort: 5, source });

type TrainClass = 'Sleeper' | '3AC' | '2AC' | 'Chair car';
const TRAIN_CLASSES: Record<TrainClass, { label: string; comfort: Comfort }> = {
  Sleeper: { label: 'Sleeper class train', comfort: 2 },
  '3AC': { label: '3AC sleeper train', comfort: 4 },
  '2AC': { label: '2AC sleeper train', comfort: 5 },
  'Chair car': { label: 'AC chair car train', comfort: 4 },
};
const train = (
  from: string,
  to: string,
  trainClass: TrainClass,
  details: Omit<Details, 'label' | 'comfort'>,
) => connect('train', from, to, { ...TRAIN_CLASSES[trainClass], ...details });

const bus = (from: string, to: string, details: Details) => connect('bus', from, to, details);
const taxi = (from: string, to: string, details: Details) => connect('taxi', from, to, details);

/** Fuel, tolls and parking for your own car, at about ₹9 to ₹13 per km. */
const ownCar = (from: string, to: string, roadKm: number, hours: number, season?: Season) =>
  connect('car', from, to, {
    label: 'Own car',
    price: [roadKm * 9, roadKm * 13],
    hours,
    comfort: 3,
    seats: 4,
    season,
    estimate: `about ${roadKm} km of road at ₹9 to ₹13 per km for fuel and tolls`,
  });

const ROME2RIO = 'https://www.rome2rio.com/s';

export const connections: readonly Connection[] = [
  // ---------- Leh ----------
  flight(
    'delhi',
    'leh',
    [7000, 13000],
    5.5,
    'https://www.airindia.com/en-in/book-flights/delhi-to-leh-flights',
  ),
  flight(
    'chandigarh',
    'leh',
    [8000, 14000],
    5,
    'https://www.ixigo.com/flight-schedule/chandigarh-leh-ixc-ixl',
  ),
  flight(
    'srinagar',
    'leh',
    [4700, 12700],
    5,
    'https://www.airindia.com/en/book-flights/srinagar-to-leh-flights',
  ),
  bus('delhi', 'leh', {
    label: 'HRTC ordinary bus',
    price: [1839, 1839],
    hours: 31.5,
    comfort: 1,
    overnight: true,
    season: HRTC_LEH_BUS,
    source:
      'https://www.timesbull.com/business/delhi-leh-bus-service-to-resume-from-may-26-know-fare-route-timings-747975.html',
  }),
  bus('manali', 'leh', {
    label: 'HRTC ordinary bus',
    price: [833, 1250],
    hours: 14,
    comfort: 1,
    season: HRTC_LEH_BUS,
    source: 'https://discoverwithdheeraj.com/manali-leh-bus-service/',
  }),
  taxi('manali', 'leh', {
    label: 'Shared taxi',
    price: [2000, 3500],
    hours: 15,
    comfort: 2,
    season: MANALI_LEH_ROAD,
    source: 'https://discoverwithdheeraj.com/leh-ladakh-faqs-public-transport-budget-travel',
  }),
  bus('srinagar', 'leh', {
    label: 'JKSRTC bus',
    price: [450, 1300],
    hours: 17,
    comfort: 1,
    season: SRINAGAR_LEH_ROAD,
    source: 'https://discoverwithdheeraj.com/srinagar-leh-bus-service',
  }),
  taxi('srinagar', 'leh', {
    label: 'Shared taxi',
    price: [2000, 5000],
    hours: 15,
    comfort: 2,
    season: SRINAGAR_LEH_ROAD,
    source: 'https://discoverwithdheeraj.com/srinagar-leh-bus-service',
  }),

  // ---------- Srinagar and Jammu ----------
  flight(
    'delhi',
    'srinagar',
    [4300, 8200],
    5.5,
    'https://www.kayak.co.in/flight-routes/Delhi-DEL/Srinagar-SXR',
  ),
  flight(
    'chandigarh',
    'srinagar',
    [3900, 11000],
    5,
    'https://www.ixigo.com/flight-schedule/chandigarh-srinagar-ixc-sxr',
  ),
  train('jammu', 'srinagar', 'Chair car', {
    price: [665, 880],
    hours: 6,
    source:
      'https://trak.in/stories/jammu-srinagar-vande-bharat-starts-rs-715-fare-5-hrs-journey-via-vaishno-devi/',
  }),
  bus('jammu', 'srinagar', {
    label: 'JKSRTC bus',
    price: [400, 850],
    hours: 8,
    comfort: 1,
    season: JAMMU_SRINAGAR_ROAD,
    source: 'https://jammuvirasat.com/?p=12290',
  }),
  taxi('jammu', 'srinagar', {
    label: 'Shared taxi',
    price: [950, 1200],
    hours: 6.5,
    comfort: 2,
    season: JAMMU_SRINAGAR_ROAD,
    estimate: 'the ₹800 to ₹1,000 seat fare from before the 18% rise of April 2026, plus 18%',
  }),
  train('delhi', 'jammu', 'Sleeper', {
    price: [320, 380],
    hours: 10.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/Jammu`,
  }),
  train('delhi', 'jammu', '3AC', {
    price: [800, 1100],
    hours: 10.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/Jammu`,
  }),
  train('delhi', 'jammu', '2AC', {
    price: [1100, 1500],
    hours: 10.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/Jammu`,
  }),
  bus('delhi', 'jammu', {
    label: 'AC sleeper bus',
    price: [630, 1770],
    hours: 13,
    comfort: 3,
    overnight: true,
    source: 'https://www.zingbus.com/bus-tickets/delhi-to-jammu-bus-route',
  }),
  train('chandigarh', 'jammu', 'Sleeper', {
    price: [240, 290],
    hours: 7.5,
    source: `${ROME2RIO}/Kharar/Jammu`,
  }),
  train('chandigarh', 'jammu', '3AC', {
    price: [600, 800],
    hours: 7.5,
    source: `${ROME2RIO}/Kharar/Jammu`,
  }),
  bus('chandigarh', 'jammu', {
    label: 'AC bus',
    price: [480, 1400],
    hours: 7.5,
    comfort: 3,
    source: `${ROME2RIO}/Kharar/Jammu`,
  }),
  train('jaipur', 'jammu', 'Sleeper', {
    price: [465, 495],
    hours: 16.5,
    overnight: true,
    source: 'https://confirmtkt.com/trains/jaipur-to-jammu-train-tickets',
  }),
  train('jaipur', 'jammu', '3AC', {
    price: [1250, 1295],
    hours: 16.5,
    overnight: true,
    source: 'https://confirmtkt.com/trains/jaipur-to-jammu-train-tickets',
  }),

  // ---------- Manali ----------
  bus('delhi', 'manali', {
    label: 'HRTC ordinary bus',
    price: [870, 915],
    hours: 14.5,
    comfort: 1,
    overnight: true,
    source:
      'https://cabbazar.com/blog/delhi/delhi-to-manali-bus-booking-vs-cabbazar-taxi-compare-fare-travel-time-and-group-cost/',
  }),
  bus('delhi', 'manali', {
    label: 'AC Volvo bus',
    price: [944, 1428],
    hours: 13,
    comfort: 3,
    overnight: true,
    source:
      'https://cabbazar.com/blog/delhi/delhi-to-manali-bus-booking-vs-cabbazar-taxi-compare-fare-travel-time-and-group-cost/',
  }),
  bus('chandigarh', 'manali', {
    label: 'HRTC ordinary bus',
    price: [625, 654],
    hours: 10,
    comfort: 1,
    source: 'https://www.easemytrip.com/bus/chandigarh-to-manali-bus-tickets',
  }),
  bus('chandigarh', 'manali', {
    label: 'AC Volvo bus',
    price: [863, 1146],
    hours: 8,
    comfort: 3,
    source: 'https://www.ixigo.com/buses/chandigarh-manali-sts',
  }),

  // ---------- Between the start cities ----------
  train('delhi', 'chandigarh', 'Chair car', {
    price: [800, 800],
    hours: 4.5,
    source: 'https://bajajfinserv.in/12045-train-route',
  }),
  train('delhi', 'chandigarh', 'Sleeper', {
    price: [180, 240],
    hours: 5,
    overnight: true,
    estimate:
      'the Netaji Express (12311) stops here at about 1:35 am, but only its Delhi-Kalka fare was found',
  }),
  bus('delhi', 'chandigarh', {
    label: 'AC bus',
    price: [359, 900],
    hours: 5,
    comfort: 3,
    source: 'https://www.zingbus.com/blog/delhi-to-chandigarh-by-bus-travel-guide-2026/',
  }),
  train('jaipur', 'delhi', 'Sleeper', {
    price: [210, 260],
    hours: 6.5,
    source: 'https://www.railmitra.com/blog/delhi-to-jaipur-train-guide-railmitra',
  }),
  train('jaipur', 'delhi', 'Chair car', {
    price: [515, 1060],
    hours: 5.5,
    source: 'https://www.railmitra.com/blog/delhi-to-jaipur-train-guide-railmitra',
  }),
  bus('jaipur', 'delhi', {
    label: 'Ordinary bus',
    price: [300, 700],
    hours: 6.5,
    comfort: 1,
    source: 'https://www.abhibus.com/buses/120/Jaipur-Delhi',
  }),
  bus('jaipur', 'delhi', {
    label: 'AC bus',
    price: [600, 1200],
    hours: 6.5,
    comfort: 3,
    source: 'https://www.abhibus.com/buses/120/Jaipur-Delhi',
  }),
  train('jaipur', 'chandigarh', 'Sleeper', {
    price: [340, 340],
    hours: 13.5,
    overnight: true,
    source: 'https://www.nativeplanet.com/trains/jaipur-to-chandigarh-trains/',
  }),
  train('jaipur', 'chandigarh', '3AC', {
    price: [705, 785],
    hours: 13.5,
    overnight: true,
    source: 'https://www.nativeplanet.com/trains/jaipur-to-chandigarh-trains/',
  }),
  train('jaipur', 'chandigarh', 'Chair car', {
    price: [1200, 1600],
    hours: 8,
    estimate: 'Vande Bharat 20977 takes about 7 hours, but no Jaipur-Chandigarh fare was found',
  }),

  // ---------- Shimla ----------
  bus('delhi', 'shimla', {
    label: 'HRTC ordinary bus',
    price: [450, 500],
    hours: 10.5,
    comfort: 1,
    source: `${ROME2RIO}/Delhi/Shimla`,
  }),
  bus('delhi', 'shimla', {
    label: 'AC Volvo bus',
    price: [1000, 1067],
    hours: 10,
    comfort: 3,
    overnight: true,
    source: 'https://www.easemytrip.com/bus/delhi-to-shimla-bus-tickets',
  }),
  bus('chandigarh', 'shimla', {
    label: 'HRTC ordinary bus',
    price: [270, 288],
    hours: 6,
    comfort: 1,
    source: 'https://www.easemytrip.com/bus/Chandigarh-to-Shimla-bus-tickets',
  }),
  bus('chandigarh', 'shimla', {
    label: 'AC Volvo bus',
    price: [286, 469],
    hours: 4.5,
    comfort: 3,
    source: 'https://www.abhibus.com/bus-booking/ac-buses-from-chandigarh-shimla-ticket-booking',
  }),
  train('delhi', 'kalka', 'Sleeper', {
    price: [200, 250],
    hours: 7,
    overnight: true,
    source: `${ROME2RIO}/Delhi/Shimla`,
  }),
  train('delhi', 'kalka', 'Chair car', {
    price: [700, 900],
    hours: 5,
    estimate: 'the Kalka Shatabdi takes 4 hours, but no rupee fare was found',
  }),
  connect('train', 'chandigarh', 'kalka', {
    label: 'Local train',
    price: [50, 100],
    hours: 1.5,
    comfort: 2,
    estimate: 'the ride takes about 40 minutes, but no current rupee fare was found',
  }),
  connect('train', 'kalka', 'shimla', {
    label: 'Toy train',
    price: [265, 630],
    hours: 6,
    comfort: 3,
    source: 'https://travelcoffee.in/blog/kalka-to-shimla-toy-train-guide',
  }),
  bus('kalka', 'shimla', {
    label: 'HRTC ordinary bus',
    price: [220, 320],
    hours: 4.5,
    comfort: 1,
    source: 'https://www.easemytrip.com/bus/kalka-to-shimla-bus-tickets/',
  }),

  // ---------- Dharamshala ----------
  flight(
    'delhi',
    'dharamshala',
    [4150, 7230],
    5.5,
    'https://www.in.cheapflights.com/flights-to-Dharamshala/Delhi/',
  ),
  bus('delhi', 'dharamshala', {
    label: 'AC Volvo bus',
    price: [787, 2070],
    hours: 11,
    comfort: 3,
    overnight: true,
    source: 'https://www.zingbus.com/bus-tickets/delhi-to-dharamshala-bus-route',
  }),
  bus('chandigarh', 'dharamshala', {
    label: 'HRTC ordinary bus',
    price: [384, 489],
    hours: 6.5,
    comfort: 1,
    source: 'https://www.easemytrip.com/bus/chandigarh-to-dharamshala-bus-tickets',
  }),
  bus('chandigarh', 'dharamshala', {
    label: 'AC Volvo bus',
    price: [449, 1316],
    hours: 7,
    comfort: 3,
    source:
      'https://www.abhibus.com/bus-booking/ac-buses-from-chandigarh-dharamshala-himachalpradesh-ticket-booking',
  }),
  train('delhi', 'pathankot', 'Sleeper', {
    price: [280, 340],
    hours: 10,
    overnight: true,
    source: `${ROME2RIO}/Delhi-Junction-Station/Pathankot-Cantt`,
  }),
  train('delhi', 'pathankot', '3AC', {
    price: [700, 950],
    hours: 10,
    overnight: true,
    source: `${ROME2RIO}/Delhi-Junction-Station/Pathankot-Cantt`,
  }),
  bus('pathankot', 'dharamshala', {
    label: 'HRTC ordinary bus',
    price: [230, 330],
    hours: 3.5,
    comfort: 1,
    source: `${ROME2RIO}/Pathankot-Cantt/Dharamsala`,
  }),
  taxi('pathankot', 'dharamshala', {
    label: 'Private taxi',
    price: [3300, 4000],
    hours: 2.5,
    comfort: 3,
    seats: 4,
    estimate: 'the Rome2Rio taxi fare from Bhagsu, which is next to Dharamshala',
  }),

  // ---------- Rishikesh, Haridwar, Dehradun and Mussoorie ----------
  bus('delhi', 'rishikesh', {
    label: 'AC bus',
    price: [380, 1500],
    hours: 6,
    comfort: 3,
    source: `${ROME2RIO}/Delhi/Rishikesh-RKSH`,
  }),
  train('delhi', 'rishikesh', 'Sleeper', {
    price: [200, 300],
    hours: 8.5,
    estimate: 'Rome2Rio shows ₹200 to ₹1,600 for all classes, without a separate sleeper fare',
  }),
  train('delhi', 'haridwar', 'Sleeper', {
    price: [190, 240],
    hours: 6.5,
    source: `${ROME2RIO}/Delhi/Haridwar`,
  }),
  train('delhi', 'haridwar', 'Chair car', {
    price: [1110, 1400],
    hours: 6,
    source: 'https://www.confirmtkt.com/train-seat-availability/12017-ddn-shtbdi-exp',
  }),
  bus('haridwar', 'rishikesh', {
    label: 'Shared auto or local bus',
    price: [40, 100],
    hours: 1.5,
    comfort: 1,
    estimate: 'traveller posts and booking sites disagree, from ₹30 to ₹100',
  }),
  taxi('haridwar', 'rishikesh', {
    label: 'Private taxi',
    price: [550, 700],
    hours: 1,
    comfort: 3,
    seats: 4,
    source: `${ROME2RIO}/haridwar/rishikesh`,
  }),
  bus('chandigarh', 'rishikesh', {
    label: 'AC bus',
    price: [299, 548],
    hours: 6,
    comfort: 3,
    source: 'https://www.easemytrip.com/bus/chandigarh-to-rishikesh-bus-tickets',
  }),
  bus('chandigarh', 'haridwar', {
    label: 'Ordinary bus',
    price: [300, 500],
    hours: 5.5,
    comfort: 1,
    estimate: 'no fare was found, so this follows the Chandigarh-Rishikesh bus',
  }),
  train('jaipur', 'haridwar', 'Sleeper', {
    price: [310, 370],
    hours: 12.5,
    overnight: true,
    source: `${ROME2RIO}/Haridwar/Jaipur`,
  }),
  train('jaipur', 'haridwar', '3AC', {
    price: [800, 1000],
    hours: 12.5,
    overnight: true,
    source: `${ROME2RIO}/Haridwar/Jaipur`,
  }),
  bus('jaipur', 'haridwar', {
    label: 'AC sleeper bus',
    price: [589, 2300],
    hours: 11.5,
    comfort: 3,
    overnight: true,
    source: 'https://www.ixigo.com/buses/jaipur-haridwar-sts',
  }),
  train('delhi', 'dehradun', 'Chair car', {
    price: [1065, 1065],
    hours: 6,
    estimate: 'the Vande Bharat fare from its 2023 launch, because no newer fare was found',
  }),
  bus('delhi', 'dehradun', {
    label: 'Ordinary bus',
    price: [228, 241],
    hours: 6.5,
    comfort: 1,
    source: 'https://www.uber.com/in/en/r/intercity/delhi-new-delhi-to-dehradun-uttarakhand/',
  }),
  bus('delhi', 'dehradun', {
    label: 'AC Volvo bus',
    price: [494, 709],
    hours: 6.5,
    comfort: 3,
    source: 'https://zingbus.com/bus-tickets/delhi-to-dehradun-bus-route',
  }),
  bus('chandigarh', 'dehradun', {
    label: 'AC bus',
    price: [540, 800],
    hours: 6.5,
    comfort: 3,
    estimate: 'AbhiBus shows a starting fare of ₹540, but no upper fare was found',
  }),
  bus('dehradun', 'mussoorie', {
    label: 'Local bus',
    price: [80, 150],
    hours: 2,
    comfort: 1,
    estimate: 'no state bus fare was found',
  }),
  taxi('dehradun', 'mussoorie', {
    label: 'Shared taxi',
    price: [300, 500],
    hours: 2,
    comfort: 2,
    estimate: 'the shared taxi fare from Dehradun airport',
  }),
  bus('delhi', 'mussoorie', {
    label: 'AC Volvo bus',
    price: [800, 1200],
    hours: 8.5,
    comfort: 3,
    overnight: true,
    source: 'https://trekgo.in/blog/how-to-reach-mussoorie-from-delhi-by-road-and-train',
  }),

  // ---------- Nainital ----------
  train('delhi', 'kathgodam', 'Sleeper', {
    price: [210, 250],
    hours: 8.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/R%C4%81nikhet`,
  }),
  train('delhi', 'kathgodam', '3AC', {
    price: [550, 700],
    hours: 8.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/R%C4%81nikhet`,
  }),
  train('delhi', 'kathgodam', 'Chair car', {
    price: [1000, 1000],
    hours: 6.5,
    source: 'https://ixigo.com/by-train-rail/kathgodam-to-delhi-by-train',
  }),
  train('jaipur', 'kathgodam', 'Sleeper', {
    price: [340, 340],
    hours: 14.5,
    overnight: true,
    source: 'https://adanione.com/train-routes/jaipur-to-kathgodam-trains',
  }),
  train('jaipur', 'kathgodam', '3AC', {
    price: [920, 920],
    hours: 14.5,
    overnight: true,
    source: 'https://adanione.com/train-routes/jaipur-to-kathgodam-trains',
  }),
  taxi('kathgodam', 'nainital', {
    label: 'Shared taxi',
    price: [150, 350],
    hours: 1.5,
    comfort: 2,
    source: 'https://trekgo.in/blog/kathgodam-to-nainital-travel-guide',
  }),
  taxi('kathgodam', 'nainital', {
    label: 'Private taxi',
    price: [800, 1588],
    hours: 1.5,
    comfort: 3,
    seats: 4,
    source: 'https://cabbazar.com/taxi/cab/kathgodam-to-nainital',
  }),
  bus('delhi', 'nainital', {
    label: 'Ordinary bus',
    price: [500, 783],
    hours: 9,
    comfort: 1,
    source: 'https://www.trivenicabs.in/bus-vs-cab/delhi-to-nainital',
  }),
  bus('delhi', 'nainital', {
    label: 'AC Volvo bus',
    price: [900, 1500],
    hours: 8.5,
    comfort: 3,
    overnight: true,
    source: 'https://www.abhibus.com/buses/238/Delhi-Nainital',
  }),

  // ---------- Jaisalmer and Udaipur ----------
  flight(
    'delhi',
    'jaisalmer',
    [6400, 9700],
    6,
    'https://www.ixigo.com/flight-schedule/new-delhi-jaisalmer-del-jsa',
  ),
  train('delhi', 'jaisalmer', 'Sleeper', {
    price: [435, 550],
    hours: 18.5,
    overnight: true,
    source: 'https://www.ixigo.com/trains/14087',
  }),
  train('delhi', 'jaisalmer', '3AC', {
    price: [1170, 1295],
    hours: 18.5,
    overnight: true,
    source: 'https://www.ixigo.com/trains/14087',
  }),
  train('jaipur', 'jaisalmer', 'Sleeper', {
    price: [350, 350],
    hours: 13.5,
    overnight: true,
    source: 'https://www.adanione.com/train-routes/jaisalmer-to-jaipur-trains',
  }),
  train('jaipur', 'jaisalmer', '3AC', {
    price: [700, 800],
    hours: 13.5,
    overnight: true,
    source: 'https://awaywiththesteiners.com/overnight-train-jaipur-to-jaisalmer/',
  }),
  flight(
    'delhi',
    'udaipur',
    [4500, 6000],
    5.5,
    'https://www.airindia.com/en-in/book-flights/delhi-to-udaipur-flights',
  ),
  train('delhi', 'udaipur', 'Sleeper', {
    price: [350, 420],
    hours: 13.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/Udaipur-Rajasthan-India`,
  }),
  train('delhi', 'udaipur', '3AC', {
    price: [900, 1200],
    hours: 13.5,
    overnight: true,
    source: `${ROME2RIO}/Delhi/Udaipur-Rajasthan-India`,
  }),
  train('jaipur', 'udaipur', 'Chair car', {
    price: [985, 1275],
    hours: 7.5,
    source:
      'https://udaipurtimes.com/travel-and-tourism/fare-vande-bharat-udaipur-jaipur/cid12290946.htm',
  }),
  bus('jaipur', 'udaipur', {
    label: 'RSRTC ordinary bus',
    price: [350, 499],
    hours: 9,
    comfort: 1,
    source: 'https://www.abhibus.com/buses/122/Jaipur-Udaipur',
  }),
  bus('jaipur', 'udaipur', {
    label: 'AC bus',
    price: [768, 1267],
    hours: 7.5,
    comfort: 3,
    source: 'https://www.zingbus.com/bus-tickets/jaipur-to-udaipur-bus-route',
  }),

  // ---------- Amritsar ----------
  train('delhi', 'amritsar', 'Sleeper', {
    price: [290, 290],
    hours: 9.5,
    overnight: true,
    source: 'https://traveltriangle.com/blog/delhi-to-amritsar-trains/',
  }),
  train('delhi', 'amritsar', '3AC', {
    price: [700, 770],
    hours: 9.5,
    overnight: true,
    source: 'https://traveltriangle.com/blog/delhi-to-amritsar-trains/',
  }),
  train('delhi', 'amritsar', 'Chair car', {
    price: [1100, 1100],
    hours: 7.5,
    source: 'https://www.goibibo.com/trains/12013-detail/',
  }),
  train('chandigarh', 'amritsar', 'Chair car', {
    price: [700, 700],
    hours: 5.5,
    source: 'https://www.cleartrip.com/tourism/routes/dd/chandigarh-to-amritsar-route.html',
  }),
  bus('chandigarh', 'amritsar', {
    label: 'AC bus',
    price: [412, 1567],
    hours: 5.5,
    comfort: 3,
    source: 'https://www.easemytrip.com/bus/chandigarh-to-amritsar-bus-tickets/',
  }),
  train('jaipur', 'amritsar', 'Sleeper', {
    price: [470, 480],
    hours: 19.5,
    overnight: true,
    source: 'https://www.confirmtkt.com/trains/jaipur-to-amritsar-train-tickets',
  }),
  train('jaipur', 'amritsar', '3AC', {
    price: [1235, 1235],
    hours: 19.5,
    overnight: true,
    source: 'https://www.confirmtkt.com/trains/jaipur-to-amritsar-train-tickets',
  }),

  // ---------- Varanasi ----------
  flight(
    'delhi',
    'varanasi',
    [5400, 7200],
    5.5,
    'https://airindia.com/en/book-flights/delhi-to-varanasi-flights',
  ),
  train('delhi', 'varanasi', 'Sleeper', {
    price: [400, 495],
    hours: 11.5,
    overnight: true,
    source: 'https://adanione.com/train-routes/banaras-to-new-delhi-trains',
  }),
  train('delhi', 'varanasi', '3AC', {
    price: [790, 1000],
    hours: 11.5,
    overnight: true,
    source: 'https://adanione.com/train-routes/banaras-to-new-delhi-trains',
  }),
  train('delhi', 'varanasi', 'Chair car', {
    price: [1440, 1800],
    hours: 9,
    source: 'https://www.fabhotels.com/blog/indian-railways/vande-bharat-new-delhi-to-varanasi',
  }),
  train('jaipur', 'varanasi', 'Sleeper', {
    price: [420, 500],
    hours: 18.5,
    overnight: true,
    source: `${ROME2RIO}/Jaipur/Varanasi`,
  }),
  train('jaipur', 'varanasi', '3AC', {
    price: [1100, 1400],
    hours: 18.5,
    overnight: true,
    source: `${ROME2RIO}/Jaipur/Varanasi`,
  }),
  train('chandigarh', 'varanasi', 'Sleeper', {
    price: [450, 550],
    hours: 17.5,
    overnight: true,
    source: `${ROME2RIO}/Varanasi/Chand%C4%ABgarh`,
  }),
  train('chandigarh', 'varanasi', '3AC', {
    price: [1100, 1500],
    hours: 17.5,
    overnight: true,
    source: `${ROME2RIO}/Varanasi/Chand%C4%ABgarh`,
  }),

  // ---------- Beaches ----------
  flight(
    'delhi',
    'goa',
    [5000, 9000],
    6.5,
    'https://www.airindia.com/en-in/book-flights/delhi-to-goa-flights',
  ),
  flight(
    'jaipur',
    'goa',
    [5650, 6500],
    6.5,
    'https://www.in.cheapflights.com/flights-to-Goa/Jaipur/',
  ),
  flight(
    'chandigarh',
    'goa',
    [7150, 8400],
    7,
    'https://www.airindia.com/en/book-flights/chandigarh-to-goa-flights',
  ),
  train('delhi', 'goa', 'Sleeper', {
    price: [750, 780],
    hours: 39.5,
    overnight: true,
    source: 'https://www.ixigo.com/trains/12780',
  }),
  train('delhi', 'goa', '3AC', {
    price: [2010, 2050],
    hours: 39.5,
    overnight: true,
    source: 'https://www.ixigo.com/trains/12780',
  }),
  connect('train', 'delhi', 'goa', {
    label: 'Rajdhani 3AC train',
    price: [3085, 3725],
    hours: 27.5,
    comfort: 4,
    overnight: true,
    source: 'https://erail.in/train-fare/22414',
  }),
  train('delhi', 'puri', 'Sleeper', {
    price: [715, 750],
    hours: 32,
    overnight: true,
    source: 'https://www.bajajfinserv.in/12802-purushottam-exp-train-route',
  }),
  train('delhi', 'puri', '3AC', {
    price: [1965, 1965],
    hours: 32,
    overnight: true,
    source: 'https://www.bajajfinserv.in/12802-purushottam-exp-train-route',
  }),
  flight(
    'delhi',
    'bhubaneswar',
    [4800, 7700],
    6,
    'https://goibibo.com/flights/delhi-to-bhubaneswar-flight-schedule',
  ),
  bus('bhubaneswar', 'puri', {
    label: 'Local bus',
    price: [90, 150],
    hours: 2.5,
    comfort: 2,
    estimate: 'AbhiBus shows a starting fare of ₹86, but no upper fare was found',
  }),
  taxi('bhubaneswar', 'puri', {
    label: 'Private taxi',
    price: [1400, 2500],
    hours: 2,
    comfort: 4,
    seats: 4,
    source: 'https://unchartedlens.com/routes/india/bhubaneswar-airport-bbi-to-puri/',
  }),
  train('delhi', 'varkala', 'Sleeper', {
    price: [885, 915],
    hours: 49,
    overnight: true,
    source: 'https://www.confirmtkt.com/train-seat-availability/12626-kerala-express',
  }),
  train('delhi', 'varkala', '3AC', {
    price: [2380, 2600],
    hours: 49,
    overnight: true,
    estimate: 'RailMitra shows ₹2,380 from an older fare table, and no newer fare was found',
  }),
  flight(
    'delhi',
    'thiruvananthapuram',
    [8000, 13000],
    7.5,
    'https://airindia.com/en/book-flights/delhi-to-thiruvananthapuram-flights',
  ),
  connect('train', 'thiruvananthapuram', 'varkala', {
    label: 'Express train',
    price: [120, 300],
    hours: 2,
    comfort: 3,
    estimate: 'Rome2Rio shows ₹120 to ₹950 for all classes, and this leaves out the AC classes',
  }),
  taxi('thiruvananthapuram', 'varkala', {
    label: 'Private taxi',
    price: [1000, 1500],
    hours: 1.5,
    comfort: 4,
    seats: 4,
    estimate: 'Rome2Rio shows ₹800 to ₹1,000 from the city, and airport taxis ask for more',
  }),
  flight(
    'delhi',
    'port-blair',
    [9400, 12400],
    7.5,
    'https://www.goibibo.com/flights/delhi-to-port-blair-flights/',
  ),

  // ---------- Outside India ----------
  flight(
    'delhi',
    'kathmandu',
    [8000, 12000],
    6.5,
    'https://www.airindia.com/en-in/book-flights/delhi-to-kathmandu-flights',
  ),
  bus('delhi', 'kathmandu', {
    label: 'DTC AC bus',
    price: [2800, 2850],
    hours: 28.5,
    comfort: 2,
    overnight: true,
    source: 'https://dtc.delhi.gov.in/dtc/delhi-kathmandu-bus-service',
  }),
  flight(
    'delhi',
    'almaty',
    [17500, 27200],
    8.5,
    'https://www.airindia.com/en/book-flights/delhi-to-almaty-flights',
  ),
  flight(
    'delhi',
    'phuket',
    [10300, 15100],
    10,
    'https://www.airindia.com/en/book-flights/delhi-to-phuket-flights',
  ),
  flight(
    'delhi',
    'bangkok',
    [10700, 18500],
    9.5,
    'https://www.airindia.com/en-in/book-flights/delhi-to-bangkok-flights',
  ),
  flight(
    'delhi',
    'bali',
    [20600, 29000],
    13,
    'https://www.airindia.com/en-in/book-flights/delhi-to-bali-denpasar-flights',
  ),
  flight(
    'delhi',
    'colombo',
    [13200, 17800],
    8.5,
    'https://www.airindia.com/en/book-flights/delhi-to-colombo-flights',
  ),
  flight(
    'delhi',
    'hanoi',
    [14700, 21700],
    9.5,
    'https://www.airindia.com/en/book-flights/delhi-to-hanoi-flights',
  ),
  flight(
    'delhi',
    'dubai',
    [13300, 23200],
    9,
    'https://www.airindia.com/en/book-flights/delhi-to-dubai-flights',
  ),
  flight(
    'delhi',
    'kuala-lumpur',
    [13200, 20000],
    10.5,
    'https://www.airindia.com/en/book-flights/delhi-to-kuala-lumpur-flights',
  ),
  flight(
    'delhi',
    'singapore',
    [10900, 19200],
    11,
    'https://www.airindia.com/en/book-flights/delhi-to-singapore-flights',
  ),
  flight(
    'delhi',
    'maldives',
    [15500, 19700],
    9.5,
    'https://www.airindia.com/en/book-flights/delhi-to-male-flights',
  ),
  flight(
    'delhi',
    'bhutan',
    [21000, 28000],
    7.5,
    'https://expedia.co.in/lp/flights/del/pbh/delhi-to-paro',
  ),
  flight(
    'delhi',
    'tbilisi',
    [14500, 20800],
    10.5,
    'https://www.happyfares.in/flights/delhi-to-tbilisi-flight-ticket-price',
  ),
  flight(
    'delhi',
    'da-nang',
    [12600, 20000],
    14,
    'https://www.kayak.co.in/flight-routes/New-Delhi-Indira-Gandhi-Intl-DEL/Da-Nang-Intl-DAD',
  ),
  flight(
    'delhi',
    'mauritius',
    [21000, 26100],
    13,
    'https://www.airindia.com/en/book-flights/flights-to-mauritius',
  ),

  // ---------- Own car, door to door ----------
  ownCar('delhi', 'manali', 535, 12),
  ownCar('delhi', 'leh', 965, 24, MANALI_LEH_ROAD),
  ownCar('delhi', 'shimla', 345, 8),
  ownCar('delhi', 'srinagar', 810, 16, JAMMU_SRINAGAR_ROAD),
  ownCar('delhi', 'dharamshala', 475, 10),
  ownCar('delhi', 'rishikesh', 240, 5.5),
  ownCar('delhi', 'mussoorie', 290, 7),
  ownCar('delhi', 'nainital', 310, 7.5),
  ownCar('delhi', 'jaisalmer', 790, 14),
  ownCar('delhi', 'udaipur', 665, 12),
  ownCar('delhi', 'amritsar', 450, 8),
  ownCar('delhi', 'varanasi', 820, 13),
  ownCar('jaipur', 'manali', 805, 17),
  ownCar('jaipur', 'leh', 1235, 29, MANALI_LEH_ROAD),
  ownCar('jaipur', 'shimla', 615, 13),
  ownCar('jaipur', 'srinagar', 1080, 21, JAMMU_SRINAGAR_ROAD),
  ownCar('jaipur', 'dharamshala', 745, 15),
  ownCar('jaipur', 'rishikesh', 510, 10.5),
  ownCar('jaipur', 'mussoorie', 560, 12),
  ownCar('jaipur', 'nainital', 580, 12),
  ownCar('jaipur', 'jaisalmer', 560, 10),
  ownCar('jaipur', 'udaipur', 395, 7),
  ownCar('jaipur', 'amritsar', 680, 13),
  ownCar('jaipur', 'varanasi', 860, 14),
  ownCar('chandigarh', 'manali', 300, 7.5),
  ownCar('chandigarh', 'leh', 725, 19, MANALI_LEH_ROAD),
  ownCar('chandigarh', 'shimla', 115, 3.5),
  ownCar('chandigarh', 'srinagar', 560, 12, JAMMU_SRINAGAR_ROAD),
  ownCar('chandigarh', 'dharamshala', 240, 6),
  ownCar('chandigarh', 'rishikesh', 215, 5.5),
  ownCar('chandigarh', 'mussoorie', 200, 5.5),
  ownCar('chandigarh', 'nainital', 510, 11),
  ownCar('chandigarh', 'jaisalmer', 880, 16),
  ownCar('chandigarh', 'udaipur', 910, 17),
  ownCar('chandigarh', 'amritsar', 230, 4.5),
  ownCar('chandigarh', 'varanasi', 1060, 17),
];
