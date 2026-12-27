import { planFor } from '../matches';
import { readPlan } from '../plan';
import { getNetwork } from '@/data/network';
import { findPlace } from '@/engine/searchTrip';

import {
  daysOf,
  hourText,
  legDays,
  longDayText,
  moveMonth,
  nextFirst,
  readDay,
  weekdayOf,
} from '../dates';

const NOW = '2026-12-27';

test('the month that comes next', () => {
  expect(nextFirst(12, NOW)).toBe('2026-12-01');
  expect(nextFirst(1, NOW)).toBe('2027-01-01');
  expect(moveMonth('2026-12-01', 1)).toBe('2027-01-01');
  expect(moveMonth('2027-01-01', -1)).toBe('2026-12-01');
  expect(moveMonth('2027-01-01', 11)).toBe('2027-12-01');
});

test('the days of a month', () => {
  expect(daysOf('2027-02-01')).toHaveLength(28);
  expect(daysOf('2028-02-01').at(-1)).toBe('2028-02-29');
  expect(weekdayOf('2027-01-15')).toBe(5);
  expect(longDayText('2027-01-15')).toBe('Friday 15 January');
});

test('reads only days that one can plan for', () => {
  expect(readDay('2027-01-15', NOW)).toBe('2027-01-15');
  for (const day of ['2027-02-30', NOW, '2026-01-01', '2028-01-15', '15-01-2027', 5, null]) {
    expect(readDay(day, NOW)).toBeNull();
  }
});

test('hours are rough', () => {
  expect([0, 2, 6, 12, 14.4, 17.6, 20, 23.7].map(hourText)).toEqual([
    'midnight',
    '2 am',
    '6 am',
    'noon',
    '2 pm',
    '6 pm',
    '8 pm',
    'midnight',
  ]);
});

test('each leg has its days, also after a night on the way', () => {
  const plan = readPlan({ from: 'delhi', to: 'goa', days: 7, month: 1, budget: 50_000 });
  const goa = findPlace(getNetwork('delhi'), 'goa');
  const { ways } = planFor(plan, goa)!;
  const flight = ways.find(({ mode }) => mode === 'flight')!;
  const leg = flight.there.legs.find(({ connection }) => connection.mode === 'flight')!;
  expect(legDays(flight, 7, '2027-01-15', leg)).toEqual({
    leaves: '2027-01-15',
    back: '2027-01-21',
  });
  const train = ways.find(({ mode }) => mode === 'train')!;
  const days = legDays(train, 7, '2027-01-15', train.there.legs[0])!;
  expect(days.leaves <= '2027-01-15').toBe(true);
  expect(days.back > days.leaves && days.back <= '2027-01-21').toBe(true);
});
