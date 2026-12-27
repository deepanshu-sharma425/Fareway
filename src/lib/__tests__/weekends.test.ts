import { POPULAR } from '../cities';
import { findMatches } from '../matches';
import { readPlan } from '../plan';

// The 20 largest cities, in the best and in the hardest month.
const cases = POPULAR.flatMap(({ id }) => [1, 7].map((month) => [id, month] as const));

test.each(cases)('a weekend from %s in month %i has something to choose from', (from, month) => {
  const { ranked } = findMatches(readPlan({ from, month, days: 3, budget: 12000 }));
  expect(ranked.length).toBeGreaterThanOrEqual(3);
});
