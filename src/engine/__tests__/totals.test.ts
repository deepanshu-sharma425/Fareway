import { findNights, getTotals } from '../totals';
import { connection, routeOf } from './testNetwork';

describe('price', () => {
  const taxi = connection('city', 'junction', {
    mode: 'taxi',
    priceMin: 3000,
    priceMax: 5000,
    priceFor: 'vehicle',
    seats: 4,
  });

  test('uses the average fare of each leg', () => {
    const route = routeOf([
      connection('city', 'junction', { priceMin: 100, priceMax: 300 }),
      connection('junction', 'valley', { priceMin: 400, priceMax: 600 }),
    ]);
    const totals = getTotals(route, 1);
    expect(totals.price).toBe(700);
    expect([totals.priceMin, totals.priceMax]).toEqual([500, 900]);
  });

  test.each([
    [1, 4000],
    [4, 1000],
    [5, 1600], // two taxis for five people
  ])('shares a vehicle between %i travellers', (travellers, perPerson) => {
    expect(getTotals(routeOf([taxi]), travellers).price).toBe(perPerson);
  });
});

describe('time', () => {
  test('adds 2 hours per change, and 3 before a flight', () => {
    const route = routeOf([
      connection('city', 'junction', { hours: 3 }),
      connection('junction', 'valley', { hours: 2 }),
      connection('valley', 'peak', { hours: 1, mode: 'flight' }),
    ]);
    const totals = getTotals(route, 1);
    expect(totals.waitingHours).toBe(5);
    expect(totals.hours).toBe(11);
    expect(totals.changes).toBe(2);
  });
});

describe('night stays', () => {
  const day = (from: string, to: string, hours: number) => connection(from, to, { hours });

  test('exactly 14 hours needs no night', () => {
    expect(findNights(routeOf([day('city', 'junction', 6), day('junction', 'valley', 6)]))).toEqual(
      [],
    );
  });

  test('more than 14 hours adds one night, with its price and 10 hours', () => {
    const route = routeOf([day('city', 'junction', 7), day('junction', 'valley', 6)]);
    const totals = getTotals(route, 1);
    expect(totals.nights).toEqual([{ legIndex: 1, when: 'before' }]);
    expect(totals.hours).toBe(7 + 2 + 6 + 10);
    expect(totals.ticketPrice).toBe(200);
    expect(totals.price).toBe(200 + (800 + 1500) / 2);
  });

  test('an overnight leg starts the count again', () => {
    const route = routeOf([
      day('city', 'junction', 9),
      connection('junction', 'valley', { hours: 11, overnight: true }),
      day('valley', 'peak', 9),
    ]);
    expect(findNights(route)).toEqual([]);
  });

  test('a single leg longer than 14 hours needs a night on the way', () => {
    expect(findNights(routeOf([day('city', 'peak', 20)]))).toEqual([
      { legIndex: 0, when: 'during' },
    ]);
    expect(findNights(routeOf([day('city', 'peak', 30)]))).toHaveLength(2);
  });
});

describe('tiredness', () => {
  test('adds seat, change and waiting tiredness', () => {
    const route = routeOf([
      connection('city', 'junction', { hours: 5, comfort: 4 }), // 5 x 2 = 10
      connection('junction', 'valley', { hours: 3, comfort: 1 }), // 3 x 5 = 15
    ]);
    expect(getTotals(route, 1).tiredness).toBe(10 + 15 + 8 + 2);
  });

  test('a flight straight to a high place adds 30', () => {
    const totals = getTotals(
      routeOf([connection('city', 'peak', { mode: 'flight', hours: 5, comfort: 5 })]),
      1,
    );
    expect(totals.fastClimb).toBe(true);
    expect(totals.tiredness).toBe(5 + 30);
  });

  test('two short flights climb as fast as one', () => {
    // Valley to peak alone climbs only 1,900 m, but city to peak in one day is 3,300 m.
    const flight = { mode: 'flight', hours: 5, comfort: 5 } as const;
    const route = routeOf([
      connection('city', 'valley', flight),
      connection('valley', 'peak', flight),
    ]);
    expect(getTotals(route, 1).fastClimb).toBe(true);
  });

  test('a climb that takes a day or more is not a fast climb', () => {
    const slow = routeOf([
      connection('city', 'valley', { hours: 12, overnight: true }),
      connection('valley', 'peak', { hours: 13 }),
    ]);
    expect(getTotals(slow, 1).fastClimb).toBe(false);
  });

  test('coming down from a high place is not a climb', () => {
    const down = routeOf([connection('peak', 'city', { mode: 'flight', hours: 5 })]);
    expect(getTotals(down, 1).fastClimb).toBe(false);
  });
});
