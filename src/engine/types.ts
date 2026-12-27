/** Shared types. Nothing here knows about React or the real data. */

export type Mode = 'flight' | 'train' | 'bus' | 'taxi' | 'car';
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type Comfort = 1 | 2 | 3 | 4 | 5;
export type PlaceRole = 'start' | 'destination' | 'change';
export type PlaceTag = 'mountain' | 'beach' | 'heritage' | 'spiritual' | 'weekend';
export type Area = 'india' | 'abroad';
export type Filter = 'price' | 'comfort' | 'mix';
export type RouteTag = 'Cheapest' | 'Fastest' | 'Most comfortable';

export interface Place {
  id: string;
  name: string;
  /** The country, for a place outside India. */
  state: string;
  lat: number;
  lon: number;
  altitudeM: number;
  roles: readonly PlaceRole[];
  tags: readonly PlaceTag[];
  hasRailway: boolean;
  hasAirport: boolean;
  bestMonths: readonly Month[];
  minDays: number;
  /** Rupees per person per day, on a budget. */
  dailyCost: { stay: number; food: number; localTravel: number };
  about: string;
  /** Only for places outside India. The rules are for people with an Indian passport. */
  entry?: {
    /** Visa and entry fees in rupees per person. */
    cost: number;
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
