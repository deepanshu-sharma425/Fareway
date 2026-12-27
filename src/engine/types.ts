/** Shared types. Nothing here knows about React or the real data. */

export type Mode = 'flight' | 'train' | 'bus' | 'taxi' | 'car';
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type Comfort = 1 | 2 | 3 | 4 | 5;
export type PlaceRole = 'start' | 'destination' | 'change';
export type Area = 'india' | 'abroad';
/** What a person wants from a trip. */
export type Interest =
  | 'mountain'
  | 'snow'
  | 'beach'
  | 'nature'
  | 'adventure'
  | 'heritage'
  | 'spiritual'
  | 'food'
  | 'lively'
  | 'quiet'
  | 'close';
export type Company = 'alone' | 'couple' | 'friends' | 'family' | 'parents';
export type HotelKind = 'budget' | 'mid' | 'expensive';
export type Filter = 'price' | 'comfort' | 'mix';
export type RouteTag = 'Cheapest' | 'Fastest' | 'Most comfortable';

/** How much a place has of something, and what it is. 3 is a reason to go there. */
export type Offer = readonly [level: 1 | 2 | 3, what: string];

/** Sunday is 0, as in Date. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** 1 is quiet, and 4 is as full as it gets. */
export type Crowd = 1 | 2 | 3 | 4;

/** Something to do at a place, for the day plan. */
export interface Visit {
  /** Half is a morning or an afternoon. */
  size: 'half' | 'day' | 'evening';
  kind: Interest;
  what: string;
  /** A sunrise is no good in the afternoon. */
  time?: 'morning' | 'afternoon';
  /** Closed on these days of the week. */
  closed?: readonly Weekday[];
  /** Only in these months. */
  months?: readonly Month[];
  /** A long walk uphill, or many steps. */
  hard?: true;
}

/** Average weather, January first. */
export interface Climate {
  /** Degrees in the day. */
  high: readonly number[];
  /** Degrees at night. */
  low: readonly number[];
  /** Rain or melted snow in mm for the whole month. */
  rain: readonly number[];
}

export interface Place {
  id: string;
  name: string;
  /** The country, for a place outside India. */
  state: string;
  lat: number;
  lon: number;
  altitudeM: number;
  roles: readonly PlaceRole[];
  offers: Readonly<Partial<Record<Interest, Offer>>>;
  hasRailway: boolean;
  hasAirport: boolean;
  bestMonths: readonly Month[];
  /** Fewer days than this are not worth the way there. */
  minDays: number;
  /** With more days than this, most people run out of things to do. */
  fullDays: number;
  /** 1 is easy for everyone, 2 has many steps or short hikes, 3 needs a long walk uphill. */
  effort: 1 | 2 | 3;
  /** Rupees per person per day, with a bed in a simple room. */
  dailyCost: { stay: number; food: number; localTravel: number };
  /** Rupees per night for a whole room for two. */
  rooms: { mid: number; expensive: number };
  about: string;
  climate?: Climate;
  /** How full it is in each month, January first. Our own estimate. */
  crowds?: readonly Crowd[];
  /** Months with snow to play in, in a normal year. */
  snowMonths?: readonly Month[];
  /** The place itself shuts, so a trip in these months makes no sense. */
  closed?: {
    months: readonly Month[];
    /** Months when only a part of it is open. */
    partly?: readonly Month[];
    why: string;
  };
  /** What children like there. Only for places that are good with children. */
  children?: string;
  /** Fewer people know this place. */
  lessKnown?: boolean;
  /** What to know before booking. */
  careful?: string;
  /** Something that nearly everyone pays for once, such as a safari. Rupees per person. */
  once?: { what: string; cost: number };
  /** Only for places outside India. The rules are for people with an Indian passport. */
  entry?: {
    /** Visa and entry fees in rupees per person. */
    cost: number;
    /** A tourist fee in rupees per person for each night. */
    perNight?: number;
    rule: string;
    source: string;
  };
}

export interface Connection {
  id: string;
  from: string;
  to: string;
  mode: Mode;
  /** For example "3AC sleeper train". */
  label: string;
  priceMin: number;
  priceMax: number;
  priceFor: 'person' | 'vehicle';
  /** Seats for travellers in one vehicle. Needed when priceFor is "vehicle". */
  seats?: number;
  /** Door to door, without night halts. */
  hours: number;
  comfort: Comfort;
  overnight: boolean;
  /** Connections work both ways unless this is true. */
  oneWay?: boolean;
  openMonths: readonly Month[];
  riskyMonths: readonly Month[];
  /** Why it is closed or risky in some months. */
  closedReason?: string;
  /** Highest pass on the road. Used for the altitude warning only. */
  highestPointM?: number;
  /** Set for an estimate, when nobody checked that a direct train or flight exists. */
  mayNeedChange?: boolean;
  /** The price and the time are worked out from the distance. */
  fromDistance?: boolean;
  /** A link, or a sentence that says how the number was estimated. */
  source: string;
  /** YYYY-MM-DD */
  lastChecked: string;
  status: 'checked' | 'estimate';
}

export interface Network {
  places: readonly Place[];
  connections: readonly Connection[];
  /** The most legs in one route, when that is not the usual number. */
  maxLegs?: number;
}

/** One connection, used in one direction. */
export interface Leg {
  connection: Connection;
  from: Place;
  to: Place;
}

export type Route = readonly Leg[];

export interface NightStay {
  /** Index of the leg this night comes before, or falls inside. */
  legIndex: number;
  when: 'before' | 'during';
}

export interface RouteTotals {
  /** Average price per person, with night stays. This is what gets ranked. */
  price: number;
  /** Price range per person, with night stays. */
  priceMin: number;
  priceMax: number;
  /** Average ticket price per person, without night stays. */
  ticketPrice: number;
  hours: number;
  waitingHours: number;
  roadHours: number;
  changes: number;
  nights: readonly NightStay[];
  fastClimb: boolean;
  tiredness: number;
}

export interface Note {
  text: string;
  /** Small print, such as "General advice, not medical advice". */
  detail?: string;
}

export interface RankedRoute {
  legs: Route;
  totals: RouteTotals;
  tags: readonly RouteTag[];
  pros: readonly Note[];
  cons: readonly Note[];
}

export interface NotSuggested {
  from: Place;
  to: Place;
  labels: readonly string[];
  status: 'closed' | 'risky';
  reason: string;
}

export interface TripQuery {
  from: string;
  to: string;
  month: Month;
  travellers: number;
}

export interface TripResult {
  /** null when a direct train exists. */
  trainMessage: string | null;
  top: Record<Filter, readonly RankedRoute[]>;
  notSuggested: readonly NotSuggested[];
  routeCount: number;
}
