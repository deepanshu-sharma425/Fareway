import { searchReturn, searchTrip } from '../searchTrip';
import type { Month, RankedRoute } from '../types';
import { connection, network, place, places } from './testNetwork';

const search = (month: Month, travellers = 1) =>
  searchTrip(network, { from: 'city', to: 'peak', month, travellers });
const modes = (routes: readonly RankedRoute[]) =>
  routes.map((route) => route.legs.map((leg) => leg.connection.mode).join('+'));
const conTexts = (route: RankedRoute) => route.cons.map((con) => con.text);

describe('months', () => {
  test('shows at most three routes for each filter', () => {
    const { top, routeCount } = search(7);
    expect(routeCount).toBe(4);
    expect([top.price.length, top.comfort.length, top.mix.length]).toEqual([3, 3, 3]);
  });

  test('a closed road is left out and explained', () => {
    const { top, notSuggested } = search(12);
    expect(modes(top.price)).toEqual(['flight']);
    expect(notSuggested.map((item) => [item.from.id, item.to.id, item.status])).toEqual(
      expect.arrayContaining([
        ['valley', 'peak', 'closed'],
        ['city', 'peak', 'closed'],
      ]),
    );
    expect(notSuggested[0].reason).toBe('Snow on the pass');
  });

  test('a risky road is left out too', () => {
    const { top, notSuggested } = search(5);
    expect(modes(top.price)).toEqual(['flight']);
    expect(notSuggested.find((item) => item.from.id === 'valley')?.status).toBe('risky');
  });
});

describe('train message', () => {
  const trip = (from: string, to: string) =>
    searchTrip(network, { from, to, month: 7, travellers: 1 }).trainMessage;

  test('no station', () =>
    expect(trip('city', 'peak')).toBe(
      'No train reaches Peak. The nearest station on this route is Valley.',
    ));
  test('no station at the start, for the way back', () =>
    expect(trip('peak', 'city')).toBe(
      'No train leaves Peak. The nearest station on this route is Valley.',
    ));
  test('a station but no direct train', () =>
    expect(trip('city', 'valley')).toBe(
      'No direct train from City to Valley. Change at Junction.',
    ));
  test('a direct train', () => expect(trip('city', 'junction')).toBeNull());
});

describe('tags, pros and cons', () => {
  test('tags the cheapest, fastest and most comfortable routes', () => {
    const { top } = search(7);
    expect(top.price[0].tags).toEqual(['Cheapest']);
    expect(top.comfort[0].tags).toEqual(['Fastest', 'Most comfortable']);
  });

  test('the flight warns about altitude and changing fares', () => {
    const flight = search(12).top.price[0];
    expect(conTexts(flight)).toEqual([
      'Altitude risk: keep 1 to 2 rest days',
      'Fare changes a lot, so book early',
    ]);
    expect(flight.cons[0].detail).toBe('General advice, not medical advice');
  });

  test('a long bus trip shows its cons', () => {
    const { top } = search(10);
    const bus = top.price.find((route) => modes([route])[0] === 'bus+bus')!;
    expect(conTexts(bus)).toEqual([
      'Tiring: 23 hours by road',
      'A night on the bus',
      'Snow can close this road early or late',
    ]);
    expect(bus.pros.map((pro) => pro.text)).toContain('Slow climb to 3,500 m');
  });

  test('a car is costly alone', () => {
    const car = (travellers: number) =>
      Object.values(search(7, travellers).top)
        .flat()
        .find((route) => modes([route])[0] === 'car')!;
    expect(conTexts(car(1))).toContain('Costly alone, cheaper when shared');
    expect(conTexts(car(4))).not.toContain('Costly alone, cheaper when shared');
    expect(car(4).totals.price).toBeLessThan(car(1).totals.price);
  });

  test('a road over a very high pass gets the altitude warning', () => {
    const net = {
      places,
      connections: [connection('valley', 'peak', { hours: 13, highestPointM: 5300 })],
    };
    const { top } = searchTrip(net, { from: 'valley', to: 'peak', month: 7, travellers: 1 });
    expect(conTexts(top.price[0])).toContain('Altitude risk: keep 1 to 2 rest days');
    expect(top.price[0].pros.map((pro) => pro.text)).not.toContain('Slow climb to 3,500 m');
  });

  test('every route has at least one con and one pro', () => {
    for (const month of [1, 5, 6, 7, 10] as Month[]) {
      for (const route of Object.values(search(month).top).flat()) {
        expect(route.cons.length).toBeGreaterThan(0);
        expect(route.pros.length).toBeGreaterThan(0);
      }
    }
  });

  test('without a rule-based con, it compares the route with the others', () => {
    const net = {
      places: [place('a'), place('b', { lat: 29 })],
      connections: [
        connection('a', 'b', { mode: 'train', priceMin: 500, priceMax: 500 }),
        connection('a', 'b', { mode: 'flight', priceMin: 1400, priceMax: 1400, hours: 2 }),
      ],
    };
    const query = { from: 'a', to: 'b', month: 7, travellers: 1 } as const;
    const [train, flight] = searchTrip(net, query).top.price;
    expect(conTexts(train)).toEqual(['3 hours slower than the fastest']);
    expect(conTexts(flight)).toEqual(['₹900 more than the cheapest']);

    const single = searchTrip({ ...net, connections: [net.connections[0]] }, query);
    expect(conTexts(single.top.price[0])).toEqual(['Only option this month']);
  });
});

test('the return trip is its own search', () => {
  const back = searchReturn(network, { from: 'city', to: 'peak', month: 7, travellers: 1 });
  expect(back.top.price[0].legs[0].from.id).toBe('peak');
  // Flying down is no altitude risk, so only the changing fare is left.
  const flight = back.top.comfort.find((route) => modes([route])[0] === 'flight')!;
  expect(conTexts(flight)).toEqual(['Fare changes a lot, so book early']);
});

test('gives an empty result, not a crash, when nothing runs', () => {
  const result = searchTrip(
    { places, connections: [] },
    { from: 'city', to: 'valley', month: 7, travellers: 1 },
  );
  expect(result.top).toEqual({ price: [], comfort: [], mix: [] });
  expect(result.trainMessage).toBe('No direct train from City to Valley.');
});

test('rejects unknown places and bad traveller numbers', () => {
  const query = { from: 'city', to: 'peak', month: 7, travellers: 1 } as const;
  expect(() => searchTrip(network, { ...query, to: 'mars' })).toThrow('Unknown place: mars');
  expect(() => searchTrip(network, { ...query, travellers: 0 })).toThrow('Travellers');
});
