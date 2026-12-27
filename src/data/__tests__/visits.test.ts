import { CROWDS } from '../crowds';
import { HOLIDAYS } from '../holidays';
import { network } from '../network';
import { VISITS } from '../visits';

const PLACES = network.places.filter(({ roles }) => roles.includes('destination'));

test('every place has things to do, enough for the days that it takes', () => {
  expect(Object.keys(VISITS).sort()).toEqual(PLACES.map(({ id }) => id).sort());
  for (const { id, fullDays } of PLACES) {
    const visits = VISITS[id];
    const halves = visits.reduce(
      (sum, { size }) => sum + (size === 'day' ? 2 : size === 'half' ? 1 : 0),
      0,
    );
    // The first and the last day are partly for the way.
    expect([id, halves >= Math.max(2, (fullDays - 1) * 2 - 1)]).toEqual([id, true]);
    expect([id, visits.some(({ size }) => size === 'evening')]).toEqual([id, true]);
    expect(new Set(visits.map(({ what }) => what)).size).toBe(visits.length);
    // Nothing is closed all week.
    expect(visits.every(({ closed = [] }) => closed.length < 7)).toBe(true);
  }
});

test('every place has twelve levels for how full it is', () => {
  expect(Object.keys(CROWDS).sort()).toEqual(PLACES.map(({ id }) => id).sort());
  for (const levels of Object.values(CROWDS)) {
    expect(levels).toHaveLength(12);
    expect(levels.every((level) => level >= 1 && level <= 4)).toBe(true);
  }
});

test('the holidays are real days in the right order', () => {
  const dates = HOLIDAYS.map(({ date }) => date);
  expect([...dates].sort()).toEqual(dates);
  for (const date of dates) expect(new Date(`${date}T00:00:00Z`).toISOString()).toContain(date);
});
