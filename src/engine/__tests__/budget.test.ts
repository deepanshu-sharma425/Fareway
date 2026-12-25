import { searchBudget } from '../budget';
import type { BudgetQuery } from '../budget';
import { network } from './testNetwork';

// By price, city to valley is two trains: ₹900 and 12 hours each way. Daily cost is ₹1,000.
const search = (query: Partial<BudgetQuery>) =>
  searchBudget(network, { from: 'city', budget: 5000, days: 3, month: 12, ...query });

test('adds both ways and the daily cost', () => {
  const { trips } = search({});
  expect(trips.map((trip) => trip.place.id)).toEqual(['valley']);
  expect(trips[0].cost).toBe(900 + 900 + 3 * 1000);
  expect(trips[0].moneyLeft).toBe(200);
  expect(trips[0].daysThere).toBe(3 - 24 / 24);
});

test('leaves out a place with too little time there', () => {
  expect(search({ budget: 100000 }).trips.map((trip) => trip.place.id)).toEqual(['valley']);
  const longer = search({ budget: 100000, days: 6 }).trips.map((trip) => trip.place.id);
  expect(longer).toContain('peak');
});

test('sorts by time there first', () => {
  const { trips } = search({ budget: 100000, days: 6 });
  const days = trips.map((trip) => trip.daysThere);
  expect(days).toEqual([...days].sort((a, b) => b - a));
});

test('filters by tag', () => {
  const { trips } = search({ budget: 100000, days: 6, tag: 'mountain' });
  expect(trips.map((trip) => trip.place.id)).toEqual(['peak']);
});

test('shows the closest place when nothing fits', () => {
  const { trips, closest } = search({ budget: 500 });
  expect(trips).toEqual([]);
  expect(closest).toMatchObject({ cost: 4800, overBudget: true, tooShort: false });
  expect(closest?.place.id).toBe('valley');
});

test('says when the trip is too short, not too costly', () => {
  const { closest } = search({ budget: 100000, days: 1 });
  expect(closest).toMatchObject({ overBudget: false, tooShort: true });
});
