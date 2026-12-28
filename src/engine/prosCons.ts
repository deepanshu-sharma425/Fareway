import { t } from '@/i18n';

import { CONFIG } from './config';
import { statusInMonth } from './listRoutes';
import type { Candidate } from './rank';
import { roundPrice } from './rank';
import { isRoad } from './totals';
import type { Month, Note, Route } from './types';

export interface Winners {
  cheapest: Candidate;
  fastest: Candidate;
  comfiest: Candidate;
}

export const formatRupees = (rupees: number) => `₹${Math.round(rupees).toLocaleString('en-IN')}`;

const formatHours = (hours: number) => {
  const rounded = Math.max(1, Math.round(hours));
  return t(rounded === 1 ? '{count} hour' : '{count} hours', { count: rounded });
};

const monthBefore = (month: Month) => (month === 1 ? 12 : month - 1) as Month;
const monthAfter = (month: Month) => (month === 12 ? 1 : month + 1) as Month;

export function crossesHighPass(route: Route): boolean {
  return route.some((leg) => (leg.connection.highestPointM ?? 0) >= CONFIG.highPassM);
}

export const ALTITUDE_NOTE: Note = {
  text: 'Altitude risk: keep 1 to 2 rest days',
  detail: 'General advice, not medical advice',
};

export const hasAltitudeRisk = ({ legs, totals }: Candidate) =>
  totals.fastClimb || crossesHighPass(legs);

export const mayNeedChange = (route: Route) =>
  route.some(({ connection }) => connection.mayNeedChange);

function nearClosedSeason(route: Route, month: Month): boolean {
  return route
    .filter(isRoad)
    .some((leg) =>
      [monthBefore(month), monthAfter(month)].some(
        (near) => statusInMonth(leg.connection, near) !== 'open',
      ),
    );
}

export function getCons(
  route: Candidate,
  winners: Winners,
  routeCount: number,
  month: Month,
  travellers: number,
): Note[] {
  const { legs, totals } = route;
  const cons: Note[] = [];

  if (hasAltitudeRisk(route)) cons.push(ALTITUDE_NOTE);
  if (totals.roadHours > CONFIG.cons.longRoadHours) {
    cons.push({ text: t('Tiring: {hours} by road', { hours: formatHours(totals.roadHours) }) });
  }
  if (totals.changes >= CONFIG.cons.manyChanges) {
    cons.push({ text: t('{count} changes on the way', { count: totals.changes }) });
  }
  if (mayNeedChange(legs)) cons.push({ text: 'It can need one more change on the way' });
  if (legs.some((leg) => leg.connection.mode === 'bus' && leg.connection.overnight)) {
    cons.push({ text: 'A night on the bus' });
  }
  if (nearClosedSeason(legs, month)) {
    cons.push({ text: 'The season for this road can end early or start late' });
  }
  if (travellers === 1 && legs.some((leg) => leg.connection.priceFor === 'vehicle')) {
    cons.push({ text: 'Costly alone, cheaper when shared' });
  }
  const lowest = legs.reduce((sum, leg) => sum + leg.connection.priceMin, 0);
  const highest = legs.reduce((sum, leg) => sum + leg.connection.priceMax, 0);
  if (highest >= CONFIG.cons.fareSwing * lowest) {
    cons.push({ text: 'Fare changes a lot, so book early' });
  }

  return cons.length > 0 ? cons : [compareCon(route, winners, routeCount)];
}

/** Every route has a downside. If no rule found one, compare it with the other routes. */
function compareCon(route: Candidate, winners: Winners, routeCount: number): Note {
  if (routeCount === 1) return { text: 'Only option this month' };

  const extraPrice = roundPrice(route.totals.price) - roundPrice(winners.cheapest.totals.price);
  if (extraPrice > 0) {
    return { text: t('{price} more than the cheapest', { price: formatRupees(extraPrice) }) };
  }

  const extraHours = route.totals.hours - winners.fastest.totals.hours;
  if (extraHours >= 1) {
    return { text: t('{hours} slower than the fastest', { hours: formatHours(extraHours) }) };
  }

  if (route.totals.tiredness > winners.comfiest.totals.tiredness) {
    return { text: 'More tiring than the most comfortable route' };
  }
  return { text: 'Fares are estimates, so check before you book' };
}

export function getPros(route: Candidate, winners: Winners): Note[] {
  const { legs, totals } = route;
  const pros: Note[] = [];

  if (route === winners.cheapest) pros.push({ text: 'Cheapest way there' });
  if (route === winners.fastest) pros.push({ text: 'Fastest way there' });
  if (totals.changes === 0 && !mayNeedChange(legs)) pros.push({ text: 'No changes' });

  const destination = legs[legs.length - 1].to;
  const arrivesHigh = destination.altitudeM > CONFIG.fastClimb.aboveM;
  if (arrivesHigh && !totals.fastClimb && !crossesHighPass(legs)) {
    const height = destination.altitudeM.toLocaleString('en-IN');
    pros.push({ text: t('Slow climb to {height} m', { height }) });
  }
  if (legs.some((leg) => leg.connection.mode === 'train' && leg.connection.overnight)) {
    pros.push({ text: 'Saves a hotel night on the overnight train' });
  }
  return pros.length > 0 ? pros : [comparePro(route, winners)];
}

function comparePro(route: Candidate, winners: Winners): Note {
  const saved = roundPrice(winners.fastest.totals.price) - roundPrice(route.totals.price);
  if (saved > 0) {
    return { text: t('{price} cheaper than the fastest', { price: formatRupees(saved) }) };
  }

  const hoursSaved = winners.cheapest.totals.hours - route.totals.hours;
  if (hoursSaved >= 1) {
    return { text: t('{hours} faster than the cheapest', { hours: formatHours(hoursSaved) }) };
  }

  if (route.totals.tiredness < winners.cheapest.totals.tiredness) {
    return { text: 'Less tiring than the cheapest' };
  }
  return { text: 'A backup if the other routes are full' };
}
