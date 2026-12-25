import { dropClearlyWorse, dropLookalikes, rankRoutes } from '../rank';
import type { Candidate } from '../rank';
import { getTotals } from '../totals';
import { connection, routeOf } from './testNetwork';

/** A route with a chosen price and tiredness. The label is its name. */
function option(label: string, price: number, tiredness: number): Candidate {
  const legs = routeOf([connection('city', 'peak', { label, id: label })]);
  return { legs, totals: { ...getTotals(legs, 1), price, tiredness } };
}
const names = (routes: Candidate[]) => routes.map(({ legs }) => legs[0].connection.label);

test('price: cheapest first, and prices within ₹50 tie', () => {
  const routes = [option('tiring', 1010, 80), option('easy', 1020, 40), option('dear', 2000, 10)];
  expect(names(rankRoutes(routes, 'price'))).toEqual(['easy', 'tiring', 'dear']);
});

test('comfort: least tiring first, and ties go to the cheaper route', () => {
  const routes = [option('dear', 900, 20), option('cheap', 500, 20), option('tiring', 100, 90)];
  expect(names(rankRoutes(routes, 'comfort'))).toEqual(['cheap', 'dear', 'tiring']);
});

describe('mix', () => {
  test('picks the balanced route, not the 32-hour bus', () => {
    const routes = [
      option('bus', 1850, 160),
      option('train', 3300, 95),
      option('flight', 9000, 35),
    ];
    expect(names(rankRoutes(routes, 'mix'))[0]).toBe('train');
  });

  test('a route can not hide one very bad score behind a very good one', () => {
    // A plain average gives 0.45 to "lopsided" and 0.5 to "balanced", so it would pick wrongly.
    const routes = [
      option('cheapest', 1000, 100),
      option('comfiest', 2000, 0.0001),
      option('lopsided', 1000, 90),
      option('balanced', 1500, 50),
    ];
    expect(names(rankRoutes(routes, 'mix'))[0]).toBe('balanced');
  });

  test('one route that wins both filters comes first', () => {
    const routes = [option('worse', 1500, 50), option('best', 1000, 20)];
    expect(names(rankRoutes(routes, 'mix'))).toEqual(['best', 'worse']);
  });

  test('handles an empty list', () => expect(rankRoutes([], 'mix')).toEqual([]));
});

test('clearly worse: a route that loses on price, hours and tiredness goes away', () => {
  const withHours = (label: string, price: number, hours: number, tiredness: number) => {
    const route = option(label, price, tiredness);
    return { ...route, totals: { ...route.totals, hours } };
  };
  const routes = [
    withHours('direct', 1000, 10, 40),
    withHours('silly detour', 1300, 30, 150),
    withHours('only a little worse', 1050, 11, 42),
    withHours('dear but fast', 5000, 4, 10),
  ];
  expect(names(dropClearlyWorse(routes))).toEqual([
    'direct',
    'only a little worse',
    'dear but fast',
  ]);
});

test('lookalikes: only the better ranked of two similar trains stays', () => {
  const train = (label: string, price: number, tiredness: number) => {
    const legs = routeOf([connection('city', 'junction', { mode: 'train', label })]);
    return { legs, totals: { ...getTotals(legs, 1), price, tiredness } };
  };
  const routes = [train('Sleeper', 300, 40), train('3AC', 800, 20)];
  expect(names(dropLookalikes(rankRoutes(routes, 'price')))).toEqual(['Sleeper']);
  expect(names(dropLookalikes(rankRoutes(routes, 'comfort')))).toEqual(['3AC']);
});
