import { CONFIG } from './config';
import type { Leg, NightStay, Route, RouteTotals } from './types';

const ROAD_MODES = ['bus', 'taxi', 'car'];
export const isRoad = (leg: Leg) => ROAD_MODES.includes(leg.connection.mode);

/** Price of one leg for one person. A vehicle's price is shared by the group. */
export function pricePerPerson(leg: Leg, travellers: number): { min: number; max: number } {
  const { priceFor, priceMin, priceMax, seats = 1 } = leg.connection;
  if (priceFor === 'person') return { min: priceMin, max: priceMax };
  const vehicles = Math.ceil(travellers / seats);
  return {
    min: (priceMin * vehicles) / travellers,
    max: (priceMax * vehicles) / travellers,
  };
}

/** Waiting before a leg. There is none before the first one. */
export function waitingBefore(route: Route, index: number): number {
  if (index === 0) return 0;
  return route[index].connection.mode === 'flight'
    ? CONFIG.waiting.beforeFlight
    : CONFIG.waiting.perChange;
}

/**
 * Add a night whenever daytime travel in a row passes 14 hours.
 * An overnight leg is slept through, so it starts the count again.
 */
export function findNights(route: Route): NightStay[] {
  const limit = CONFIG.night.afterDayHours;
  const nights: NightStay[] = [];
  let dayHours = 0;

  route.forEach((leg, legIndex) => {
    if (leg.connection.overnight) {
      dayHours = 0;
      return;
    }
    const { hours } = leg.connection;
    const waiting = dayHours > 0 ? waitingBefore(route, legIndex) : 0;

    if (dayHours > 0 && dayHours + waiting + hours > limit) {
      nights.push({ legIndex, when: 'before' });
      dayHours = hours;
    } else {
      dayHours += waiting + hours;
    }
    // A single leg can be longer than a day, such as a drive from Delhi to Leh.
    while (dayHours > limit) {
      nights.push({ legIndex, when: 'during' });
      dayHours -= limit;
    }
  });
  return nights;
}

/**
 * Does the traveller climb 2,000 m or more in under 24 hours, to a place above 3,000 m?
 * It looks at legs together, because two short flights climb as fast as one.
 */
export function climbsTooFast(route: Route, nights: readonly NightStay[]): boolean {
  const { withinHours, climbM, aboveM } = CONFIG.fastClimb;

  return route.some((lastLeg, end) => {
    if (lastLeg.to.altitudeM <= aboveM) return false;
    let hours = 0;
    for (let start = end; start >= 0; start--) {
      hours += route[start].connection.hours;
      hours +=
        nights.filter((n) => n.legIndex === start && n.when === 'during').length *
        CONFIG.night.hours;
      if (hours >= withinHours) return false;
      if (lastLeg.to.altitudeM - route[start].from.altitudeM >= climbM) return true;
      hours += waitingBefore(route, start);
      if (nights.some((n) => n.legIndex === start && n.when === 'before')) {
        hours += CONFIG.night.hours;
      }
    }
    return false;
  });
}

/** One search asks this for thousands of routes, so it goes over the legs only once. */
export function getTotals(route: Route, travellers: number): RouteTotals {
  const { night, tiredness } = CONFIG;
  let ticketMin = 0;
  let ticketMax = 0;
  let travelHours = 0;
  let waitingHours = 0;
  let roadHours = 0;
  let seatTiredness = 0;
  route.forEach((leg, index) => {
    const { hours, comfort } = leg.connection;
    const price = pricePerPerson(leg, travellers);
    ticketMin += price.min;
    ticketMax += price.max;
    travelHours += hours;
    waitingHours += waitingBefore(route, index);
    if (isRoad(leg)) roadHours += hours;
    seatTiredness += hours * (tiredness.comfortBase - comfort);
  });

  const nights = findNights(route);
  const priceMin = ticketMin + nights.length * night.priceMin;
  const priceMax = ticketMax + nights.length * night.priceMax;

  const changes = route.length - 1;
  const fastClimb = climbsTooFast(route, nights);

  return {
    price: (priceMin + priceMax) / 2,
    priceMin,
    priceMax,
    ticketPrice: (ticketMin + ticketMax) / 2,
    hours: travelHours + waitingHours + nights.length * night.hours,
    waitingHours,
    roadHours,
    changes,
    nights,
    fastClimb,
    tiredness:
      seatTiredness +
      changes * tiredness.perChange +
      waitingHours * tiredness.perWaitingHour +
      (fastClimb ? tiredness.fastClimb : 0),
  };
}
