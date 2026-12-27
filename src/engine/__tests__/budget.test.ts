import {
  byCloseness,
  findTimeProblem,
  hotelPerNight,
  listCheapest,
  planPlace,
  searchBudget,
} from '../budget';
import type { BudgetQuery } from '../budget';
import { connection, connections, network, place, places } from './testNetwork';

// City to valley is two trains (₹900, 12 hours) or a bus (₹1,000, 11 hours).
const search = (query: Partial<BudgetQuery>, net = network) =>
  searchBudget(net, { from: 'city', budget: 5000, days: 3, month: 12, ...query });
const ids = (query: Partial<BudgetQuery>, net = network) =>
  search(query, net).trips.map((trip) => trip.place.id);

describe('searchBudget', () => {
  it('adds up every part of the trip', () => {
    const { trips } = search({});
    expect(trips.map((trip) => trip.place.id)).toEqual(['valley']);
    expect(trips[0]).toMatchObject({
      mode: 'train',
      daysThere: 3 - 24 / 24,
      nightsThere: 1,
      // Food for all 3 days, but the hotel and local travel only for the time there.
      costs: {
        travel: 900 + 900,
        stay: 500,
        food: 3 * 300,
        localTravel: 2 * 200,
        entry: 0,
        once: 0,
      },
      cost: 3600,
      moneyLeft: 1400,
    });
  });

  it('leaves out a place with too little time there', () => {
    expect(ids({ budget: 100000 })).toEqual(['valley']);
    expect(ids({ budget: 100000, days: 6 })).toContain('peak');
  });

  it('leaves out a place that is shut, one next door, and a way that nobody wants', () => {
    const shut = (closed: object) =>
      places.map((item) => (item.id === 'valley' ? place('valley', { lat: 32, ...closed }) : item));
    const inWinter = { closed: { months: [12 as const], why: 'Snow' } };
    expect(ids({}, { ...network, places: shut(inWinter) })).toEqual([]);
    expect(ids({ month: 11 }, { ...network, places: shut(inWinter) })).toEqual(['valley']);
    expect(ids({}, { ...network, places: shut({ lat: 28.1 }) })).toEqual([]);
    expect(ids({ avoid: ['train', 'bus'] })).toEqual([]);
    expect(search({ avoid: ['train'] }).trips[0].mode).toBe('bus');
  });

  it('pays for the hotel that the person wants, and for what everyone does there', () => {
    const valley = places[2];
    expect(hotelPerNight(valley, 'budget', 1)).toBe(500);
    // One person pays for the whole room, and three need two rooms.
    expect([1, 2, 3, 4].map((people) => hotelPerNight(valley, 'mid', people))).toEqual([
      2000, 1000, 1333, 1000,
    ]);
    const rich = search({ budget: 20000, hotel: 'expensive', travellers: 2 }).trips[0];
    expect(rich.costs.stay).toBe(3000);

    const once = { what: 'A safari', cost: 900 };
    const net = { ...network, places: [...places.slice(0, 2), { ...valley, once }] };
    expect(search({}, net).trips[0]).toMatchObject({ costs: { once: 900 }, cost: 4500 });
  });

  it('tells India and other countries apart, and adds the visa', () => {
    const entry = { cost: 700, rule: 'A visa', source: 'https://example.com' };
    const net = {
      places: [...places, place('island', { lat: 24, entry })],
      connections: [...connections, connection('city', 'island', { mode: 'flight' })],
    };
    expect(ids({ area: 'abroad' }, net)).toEqual(['island']);
    expect(ids({ area: 'india' }, net)).toEqual(['valley']);
    expect(ids({}, net).sort()).toEqual(['island', 'valley']);
    expect(search({ area: 'abroad' }, net).trips[0].costs.entry).toBe(700);
  });

  it('keeps the trips that need more, the closest one first', () => {
    const { trips, others } = search({ budget: 500 });
    expect(trips).toEqual([]);
    const [closest] = [...others].sort(byCloseness);
    expect(closest).toMatchObject({ cost: 3600, overBudget: true, tooShort: false });
    expect(closest.place.id).toBe('valley');
  });

  it('says when the trip is too short, not too costly', () => {
    const [closest] = [...search({ budget: 100000, days: 1 }).others].sort(byCloseness);
    expect(closest).toMatchObject({ overBudget: false, tooShort: true });
  });

  it('knows the cheapest trip to each place, whatever the budget is', () => {
    const cheapest = listCheapest(network, { from: 'city', days: 6, month: 12 });
    expect(cheapest.map(({ place: { id }, mode }) => [id, mode])).toEqual([
      ['valley', 'train'],
      ['peak', 'flight'],
    ]);
  });
});

describe('planPlace', () => {
  // By bus it takes 20 hours each way, and by flight 5.
  const farBus = connection('city', 'peak', { hours: 20, overnight: true, priceMin: 1000 });
  const net = { places, connections: [...connections, { ...farBus, priceMax: 1000 }] };
  const plan = (query: { days: number; budget: number; month?: 7 | 12 }) =>
    planPlace(net, { from: 'city', month: 12, ...query }, places[3])!;

  it('lists one trip for each kind of transport, the fastest first', () => {
    expect(plan({ days: 6, budget: 50000 }).ways.map(({ mode }) => mode)).toEqual([
      'flight',
      'bus',
    ]);
  });

  it('takes the fastest way that the budget allows', () => {
    expect(plan({ days: 6, budget: 50000 }).best.mode).toBe('flight');
    expect(plan({ days: 6, budget: 10000 }).best.mode).toBe('bus');
  });

  it('takes the cheaper way when two are about as fast', () => {
    const valley = planPlace(net, { from: 'city', month: 12, days: 5, budget: 50000 }, places[2])!;
    expect(valley.ways.map(({ mode }) => mode)).toEqual(['bus', 'train']);
    expect(valley.best.mode).toBe('train');
  });

  it('does not count on a car', () => {
    const { best, ways } = plan({ days: 6, budget: 50000, month: 7 });
    expect(ways.map(({ mode }) => mode)).toContain('car');
    expect(best.mode).toBe('flight');
    // The car is over the budget here too, so the bus is still the best.
    expect(plan({ days: 6, budget: 10000, month: 7 }).best.mode).toBe('bus');
  });

  it('is null when every way is closed', () => {
    const closed = { places, connections: connections.filter(({ to }) => to !== 'peak') };
    expect(
      planPlace(closed, { from: 'city', month: 12, days: 5, budget: 5000 }, places[3]),
    ).toBeNull();
  });

  describe('findTimeProblem', () => {
    const { best, ways } = plan({ days: 6, budget: 50000 });
    const bus = ways[1];

    it('has nothing to say about the best way', () => {
      expect(findTimeProblem(best, { best, ways }, best.daysThere)).toBeNull();
    });

    it('offers a faster way or more days for a slower one', () => {
      // 40 hours on the bus, against 10 in the air.
      expect(findTimeProblem(bus, { best, ways }, best.daysThere)).toEqual({
        extraDays: 1,
        extraHours: 30,
        faster: best,
      });
    });

    it('is happy after those days are added', () => {
      const longer = plan({ days: 7, budget: 50000 });
      expect(findTimeProblem(longer.ways[1], longer, best.daysThere)).toBeNull();
    });

    it('asks for enough days when no way is fast enough', () => {
      const short = plan({ days: 2, budget: 50000 });
      expect(findTimeProblem(short.best, short, 0)).toEqual({
        extraDays: 2,
        extraHours: 0,
        faster: null,
      });
    });
  });
});
