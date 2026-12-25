import type { Mode } from './types';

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
