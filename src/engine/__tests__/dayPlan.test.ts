import { network, getNetwork } from '@/data/network';
import { VISITS } from '@/data/visits';

import { planPlace } from '../budget';
import type { BudgetTrip } from '../budget';
import { makeDayPlan, timesOf } from '../dayPlan';
import type { DayPlanQuery } from '../dayPlan';
import { findPlace } from '../searchTrip';
import type { Mode, Visit } from '../types';

const PLACES = network.places.filter(({ roles }) => roles.includes('destination'));

function tripTo(to: string, days: number, month: DayPlanQuery['month'], mode?: Mode): BudgetTrip {
  const from = getNetwork('delhi');
  const plan = planPlace(
    from,
    { from: 'delhi', budget: 500_000, days, month },
    findPlace(from, to),
  )!;
  return plan.ways.find((way) => way.mode === mode) ?? plan.best;
}

function planFor(to: string, change: Partial<DayPlanQuery> & { mode?: Mode } = {}) {
  const { days = 4, month = 1, mode, ...rest } = change;
  return makeDayPlan({
    trip: tripTo(to, days, month, mode),
    visits: VISITS[to],
    days,
    month,
    likes: [],
    company: null,
    startsOn: null,
    ...rest,
  });
}

const visitsOf = ({ days }: ReturnType<typeof makeDayPlan>) =>
  days
    .flatMap(({ slots }) => slots.map(({ visit }) => visit))
    .filter((visit): visit is Visit => visit !== null && visit !== 'rest');

describe('makeDayPlan', () => {
  test('a night bus leaves on the evening before, and comes home on the last day', () => {
    const trip = tripTo('manali', 5, 1, 'bus');
    expect(trip.there.legs[0].connection.overnight).toBe(true);
    const times = timesOf(trip, 5);
    expect(times.leaves).toBe(-4);
    expect(times.home).toBeLessThanOrEqual(5 * 24);
    const plan = planFor('manali', { days: 5, mode: 'bus' });
    expect(plan.days[0]).toMatchObject({ number: 0, leavesAt: 20, slots: [] });
    expect(plan.days.at(-1)).toMatchObject({ number: 5 });
    expect(plan.days.at(-1)!.homeAt).toBeDefined();
  });

  test('no trip starts home in the middle of the night, and all are home in time', () => {
    for (const { id } of PLACES) {
      if (id === 'delhi') continue;
      for (const days of [3, 5, 8]) {
        const plan = planPlace(
          getNetwork('delhi'),
          { from: 'delhi', budget: 500_000, days, month: 6 },
          findPlace(network, id),
        );
        for (const trip of plan?.ways ?? []) {
          const { arrives, leavesBack, home } = timesOf(trip, days);
          if (leavesBack <= arrives) continue;
          expect(((leavesBack % 24) + 24) % 24).toBeGreaterThanOrEqual(6);
          expect(home).toBeLessThanOrEqual(days * 24);
        }
      }
    }
  });

  test('nothing is planned twice, and nothing before the arrival', () => {
    for (const { id } of PLACES) {
      if (id === 'delhi') continue;
      const [month] = findPlace(network, id).bestMonths;
      const { days } = planFor(id, { days: 8, month });
      const seen = visitsOf({ days, missed: [] });
      expect(new Set(seen).size).toBe(seen.length);
      const arrival = days.findIndex(({ arrivesAt }) => arrivesAt !== undefined);
      expect(days.slice(0, arrival).every(({ slots }) => slots.length === 0)).toBe(true);
    }
  });

  test('the Taj Mahal is never on a Friday, whatever the first day is', () => {
    for (const startsOn of [0, 1, 2, 3, 4, 5, 6] as const) {
      const { days } = planFor('agra', { days: 3, startsOn });
      for (const { number, slots } of days) {
        for (const { visit } of slots) {
          if (visit === null || visit === 'rest') continue;
          expect(visit.closed ?? []).not.toContain((startsOn + number - 1) % 7);
        }
      }
    }
  });

  test('it says so when a great sight is closed on the only day', () => {
    const { missed } = planFor('agra', { days: 1, startsOn: 5 });
    expect(missed.map(({ what }) => what)).toEqual(['The Taj Mahal at sunrise']);
  });

  test('what the person likes comes first', () => {
    const firstOf = (likes: DayPlanQuery['likes']) =>
      visitsOf(planFor('goa', { days: 4, likes })).find(({ size }) => size !== 'evening')!.kind;
    expect(firstOf(['heritage'])).toBe('heritage');
    expect(firstOf([])).toBe('beach');
  });

  test('no hard hikes with children or older parents, and no snow games in June', () => {
    const family = visitsOf(planFor('dharamshala', { days: 7, month: 5, company: 'family' }));
    expect(family.some(({ hard }) => hard)).toBe(false);
    const alone = visitsOf(planFor('dharamshala', { days: 7, month: 5, company: 'alone' }));
    expect(alone.some(({ hard }) => hard)).toBe(true);
    const june = visitsOf(planFor('manali', { days: 7, month: 6 }));
    expect(june.some(({ what }) => what.startsWith('Snow games'))).toBe(false);
  });

  test('the first day in Leh is for rest', () => {
    const { days } = planFor('leh', { days: 8, month: 7, mode: 'flight' });
    const arrival = days.find(({ arrivesAt }) => arrivesAt !== undefined)!;
    expect(arrival.slots[0].visit).toBe('rest');
  });
});
