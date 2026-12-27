import type { HotelKind, Mode } from './types';

/** Every number the engine uses. Change the rules here, not in the code. */
export const CONFIG = {
  maxLegs: 4,
  topRoutes: 3,

  /** A route may be 1.6 x the direct distance + 100 km long. */
  detour: { factor: 1.6, extraKm: 100 },

  waiting: { perChange: 2, beforeFlight: 3 },

  /** Daytime travel longer than this needs a night stay. */
  night: { afterDayHours: 14, priceMin: 800, priceMax: 1500, hours: 10 },

  tiredness: {
    comfortBase: 6,
    perChange: 8,
    perWaitingHour: 1,
    fastClimb: 30,
  },

  /** Climbing this much, this fast, to a place this high is a health risk. */
  fastClimb: { withinHours: 24, climbM: 2000, aboveM: 3000 },
  /** A road over a pass this high gets the altitude warning, but no extra tiredness. */
  highPassM: 5000,

  priceRounding: 50,

  /** Drop a route if another one is this many times better in price, hours and tiredness. */
  clearlyWorse: 1.1,

  plan: {
    /** A route may take 1.5 x the travel time of the fastest one with the same transport. */
    slowest: 1.5,
    /** Two ways that differ by less than this, there and back together, take about as long. */
    sameHours: 12,
    /** Losing less than this is not worth another day of holiday. */
    spareDays: 0.25,
    /** Rupees that a person pays to save an hour, or one point of tiredness, by kind of hotel. */
    worth: {
      budget: { hour: 40, tiredness: 25 },
      mid: { hour: 100, tiredness: 110 },
      expensive: { hour: 200, tiredness: 250 },
    } satisfies Record<HotelKind, { hour: number; tiredness: number }>,
    /** A place this close is no trip. */
    sameTownKm: 30,
  },

  /** How well a trip fits a person. The weights are shares of the whole score. */
  match: {
    weights: {
      wishes: 40,
      /** Instead of the wishes, when anything is fine. */
      appeal: 28,
      weather: 24,
      time: 16,
      company: 12,
      money: 8,
      words: 14,
    },
    /** What nothing, a little, a lot and the best of something are worth. */
    levels: [0, 0.4, 0.75, 1],
    /** In a straight line. Within the last one is a little close, within the first one very. */
    closeKm: [250, 500, 800],
    /** The best months are never bad, and a dry day in the wrong season is never the best. */
    weather: { inSeason: 0.55, outOfSeason: 0.6 },
    /** This many times the days that fill a place are still fine. */
    longStay: 1.5,
    /** Weather or travel time worse than this pulls the whole score down, at most to this share. */
    weakest: { fine: 0.4, least: 0.65 },
    /** Points on top of the score, or off it. */
    extra: { wanted: 45, partlyOpen: 8, unwanted: 25, effort: 30 },
    pick: {
      /** Points off for a place that is close to one above it and of the same kind. */
      alike: 14,
      /** The cheaper and the less known pick may be this many points below the best match. */
      cheaper: 16,
      lessKnown: 20,
      /** Costs less means at most this share of the best match. */
      costsLess: 0.8,
      /** Nearly as good is at most this many points below the best match, */
      range: 25,
      /** with at least this share of the wishes that the best match meets. */
      sameWishes: 0.7,
      /** Rupees, hours or degrees. Less than this is no real difference. */
      leastGain: { cheaper: 200, closer: 1, warmer: 3, cooler: 3, lessKnown: 1 },
    },
  },

  cons: { longRoadHours: 12, manyChanges: 2, fareSwing: 1.8 },

  data: {
    warnAfterDays: 180,
    /** Straight-line km per door-to-door hour that no real trip can beat. */
    maxSpeedKmh: { flight: 550, train: 120, bus: 75, taxi: 80, car: 80 } satisfies Record<
      Mode,
      number
    >,
  },
} as const;
