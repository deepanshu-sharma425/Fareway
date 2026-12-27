import { distanceKm } from '@/engine/geo';
import type { Interest, Month, Offer } from '@/engine/types';
import { isClosed, isInSeason } from '@/engine/budget';
import { pleasant, weatherIn } from '@/engine/weather';

import { places } from '../places';

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const satisfies readonly Month[];
const destinations = places.filter(({ roles }) => roles.includes('destination'));
const cases = destinations.map((place) => [place.id, place] as const);

test('there are places for every wish, in India and abroad', () => {
  expect(destinations.length).toBeGreaterThanOrEqual(100);
  expect(destinations.filter(({ entry }) => entry).length).toBeGreaterThanOrEqual(15);
  const interests: Interest[] = [
    'mountain',
    'snow',
    'beach',
    'nature',
    'adventure',
    'heritage',
    'spiritual',
    'food',
    'lively',
    'quiet',
  ];
  for (const interest of interests) {
    const good = destinations.filter(({ offers }) => (offers[interest]?.[0] ?? 0) >= 2);
    expect(good.length).toBeGreaterThanOrEqual(8);
  }
});

test.each(cases)('%s has numbers that make sense', (_, place) => {
  const { dailyCost, rooms, minDays, fullDays, climate, offers, entry } = place;
  expect(dailyCost.stay).toBeGreaterThan(200);
  // A bed for one costs less than half of a better room.
  expect(rooms.mid / 2).toBeGreaterThan(dailyCost.stay * 0.9);
  expect(rooms.expensive).toBeGreaterThan(rooms.mid * 1.5);
  expect(fullDays).toBeGreaterThanOrEqual(minDays);
  for (const numbers of [climate!.high, climate!.low, climate!.rain]) {
    expect(numbers).toHaveLength(12);
  }
  MONTHS.forEach((month) => {
    const { high, low } = weatherIn(place, month)!;
    expect(high).toBeGreaterThan(low);
  });
  for (const [, what] of Object.values(offers) as Offer[]) {
    expect(what).toMatch(/^[\p{L}\d]/u);
    expect(what).not.toMatch(/\.$|\bsafe\b/);
    expect(what.length).toBeLessThan(90);
  }
  if (entry) expect(entry.source).toMatch(/^https:\/\//);
  // Everything lies in Asia, or on an island in the Indian Ocean.
  expect(distanceKm(place, { lat: 22, lon: 79 })).toBeLessThan(6500);
});

test.each(cases)('the best months of %s are open and have good weather', (_, place) => {
  const best = MONTHS.filter((month) => isInSeason(place, month));
  expect(best.length).toBeGreaterThan(0);
  for (const month of best) {
    expect(isClosed(place, month)).toBe(false);
    // Snow or the monsoon can be the reason to go, but then the place says so.
    const isReason = place.snowMonths?.includes(month) || place.careful !== undefined;
    if (!isReason) expect(pleasant(weatherIn(place, month)!)).toBeGreaterThan(0.35);
  }
});

test.each(cases.filter(([, { offers }]) => offers.snow))(
  '%s says when there is snow',
  (_, place) => {
    expect(place.snowMonths?.length).toBeGreaterThan(0);
    for (const month of place.snowMonths ?? []) {
      // The numbers are from the town, and the snow can lie on the mountain above it.
      expect(weatherIn(place, month)!.low).toBeLessThanOrEqual(10);
    }
  },
);
