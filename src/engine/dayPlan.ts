import type { BudgetTrip } from './budget';
import { hasAltitudeRisk } from './prosCons';
import type { Company, Interest, Month, Visit, Weekday } from './types';

/**
 * A plan for every day of a trip. The times are rough: nobody knows yet which train or bus it will
 * be. A night bus leaves in the evening before the first day, and everything else at six.
 */

export type SlotTime = 'morning' | 'afternoon' | 'day' | 'evening';

export interface Slot {
  when: SlotTime;
  /** null is free time. rest is for the first day high in the mountains. */
  visit: Visit | 'rest' | null;
}

export interface PlannedDay {
  /** 0 is the evening before the first day. */
  number: number;
  /** Hours after midnight. */
  leavesAt?: number;
  arrivesAt?: number;
  leavesBackAt?: number;
  homeAt?: number;
  slots: readonly Slot[];
}

export interface DayPlan {
  days: readonly PlannedDay[];
  /** Good things that are closed on each day of this trip. */
  missed: readonly Visit[];
}

export interface DayPlanQuery {
  trip: BudgetTrip;
  visits: readonly Visit[];
  days: number;
  month: Month;
  likes: readonly Interest[];
  company: Company | null;
  /** The day of the week of the first day. null when the person has no date yet. */
  startsOn: Weekday | null;
}

const DAY = 24;
const MORNING = 6;
const NIGHT_RIDE = 20;
const HOME = 22;
/** Time to find the hotel and have tea. */
const SETTLE_HOURS = 1;
const SLOTS = [
  { when: 'morning', from: 9, to: 12 },
  { when: 'afternoon', from: 13, to: 17 },
  { when: 'evening', from: 18, to: 20 },
] as const;
/** The body needs a day to get used to thin air. */
const REST_HOURS = 24;
const REST_MIN_DAYS = 3;

/** When each way starts and ends, in hours after the first midnight of the trip. */
export function timesOf({ there, back }: BudgetTrip, days: number) {
  const isNight = (way: BudgetTrip['there']) => way.legs[0].connection.overnight;
  const leaves = isNight(there) ? NIGHT_RIDE - DAY : MORNING;
  const arrives = leaves + there.totals.hours;

  const end = days * DAY;
  let leavesBack = end - (DAY - HOME) - back.totals.hours;
  if (isNight(back)) {
    // The last evening from which the person is home in time.
    leavesBack = Math.floor((end - back.totals.hours - NIGHT_RIDE) / DAY) * DAY + NIGHT_RIDE;
  } else if (((leavesBack % DAY) + DAY) % DAY < MORNING) {
    // Nobody starts at three in the morning.
    leavesBack = Math.floor(leavesBack / DAY) * DAY - (DAY - NIGHT_RIDE);
  }
  return { leaves, arrives, leavesBack, home: leavesBack + back.totals.hours };
}

export function makeDayPlan(query: DayPlanQuery): DayPlan {
  const { trip, days, month, likes, company, startsOn } = query;
  const { leaves, arrives, leavesBack, home } = timesOf(trip, days);
  const needsEasy = company === 'family' || company === 'parents';

  // What the person likes moves up a little, and the great sights stay near the top.
  const wanted = query.visits
    .filter(({ months, hard }) => (!months || months.includes(month)) && !(hard && needsEasy))
    .map((visit, index) => ({ visit, order: index - (likes.includes(visit.kind) ? 2.5 : 0) }))
    .sort((a, b) => a.order - b.order)
    .map(({ visit }) => visit);
  const left = new Set(wanted);

  const weekday = (day: number) => (startsOn === null ? null : (((startsOn + day) % 7) as Weekday));
  const isOpen = ({ closed }: Visit, day: number) => {
    const today = weekday(day);
    return today === null || !closed?.includes(today);
  };
  const take = (day: number, when: SlotTime, ...sizes: Visit['size'][]): Visit | null => {
    const next = [...left].find(
      (visit) =>
        sizes.includes(visit.size) &&
        isOpen(visit, day) &&
        (visit.time === undefined || visit.time === when),
    );
    if (next) left.delete(next);
    return next ?? null;
  };

  const restUntil =
    hasAltitudeRisk(trip.there) && leavesBack - arrives >= REST_MIN_DAYS * DAY
      ? arrives + REST_HOURS
      : 0;

  const planSlots = (day: number): Slot[] => {
    const free = SLOTS.filter(
      ({ from, to }) => day * DAY + from >= arrives + SETTLE_HOURS && day * DAY + to <= leavesBack,
    ).map(({ when, from }) => ({ when, isRest: day * DAY + from < restUntil }));
    const has = (when: SlotTime) => free.some((slot) => slot.when === when && !slot.isRest);

    const slots: Slot[] = [];
    const rests = free.filter(({ isRest }) => isRest);
    if (rests.length > 0) {
      slots.push({ when: rests.length > 1 ? 'day' : rests[0].when, visit: 'rest' });
    }
    if (has('morning') && has('afternoon')) {
      const first = take(day, 'morning', 'half', 'day');
      if (!first || first.size === 'day') slots.push({ when: 'day', visit: first });
      else {
        slots.push({ when: 'morning', visit: first });
        slots.push({ when: 'afternoon', visit: take(day, 'afternoon', 'half') });
      }
    } else if (has('morning')) slots.push({ when: 'morning', visit: take(day, 'morning', 'half') });
    else if (has('afternoon'))
      slots.push({ when: 'afternoon', visit: take(day, 'afternoon', 'half') });
    if (has('evening')) {
      const visit = take(day, 'evening', 'evening');
      if (visit) slots.push({ when: 'evening', visit });
    }
    return slots;
  };

  /** The hour of the day, when the moment is on this day. */
  const at = (moment: number, day: number) =>
    Math.floor(moment / DAY) === day ? ((moment % DAY) + DAY) % DAY : undefined;

  const list: PlannedDay[] = [];
  for (let day = leaves < 0 ? -1 : 0; day < days; day += 1) {
    list.push({
      number: day + 1,
      leavesAt: at(leaves, day),
      arrivesAt: at(arrives, day),
      leavesBackAt: at(leavesBack, day),
      homeAt: at(home, day),
      slots: leavesBack > arrives ? planSlots(day) : [],
    });
  }
  const missed =
    startsOn === null
      ? []
      : wanted.slice(0, 4).filter((visit) => left.has(visit) && visit.closed !== undefined);
  return { days: list, missed };
}
