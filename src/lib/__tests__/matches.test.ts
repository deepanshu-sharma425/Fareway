import {
  countPlaces,
  findMatches,
  findOpenings,
  matchFor,
  planFor,
  prepareMatches,
  readWishes,
} from '../matches';
import { BUDGETS, planParams, readPlan } from '../plan';
import type { Plan } from '../plan';

const plan = (answers: Record<string, unknown>): Plan =>
  readPlan({ from: 'delhi', days: 5, budget: 15000, month: 1, ...answers });
const placesOf = (answers: Record<string, unknown>) =>
  findMatches(plan(answers)).ranked.map(({ trip }) => trip.place);
const top = (answers: Record<string, unknown>, count = 3) =>
  placesOf(answers)
    .slice(0, count)
    .map(({ id }) => id);

describe('real answers', () => {
  it('go to the snow in January', () => {
    for (const place of placesOf({ likes: 'snow', area: 'india' }).slice(0, 5))
      expect(place.snowMonths).toContain(1);
    expect(top({ likes: 'snow,mountain', area: 'india' }, 5)).toContain('manali');
  });

  it('go to a beach near Mumbai in February', () => {
    const beaches = { from: 'mumbai', month: 2, likes: 'beach', area: 'india' };
    for (const { offers } of placesOf(beaches).slice(0, 5))
      expect(offers.beach?.[0]).toBeGreaterThanOrEqual(2);
  });

  it('stay close for a weekend', () => {
    const [first] = findMatches(plan({ days: 2, budget: 6000, likes: 'close' })).ranked;
    expect(first.trip.there.totals.hours).toBeLessThan(7);
  });

  it('leave the plains in May', () => {
    const places = placesOf({ month: 5, days: 6, budget: 20000, area: 'india' });
    for (const { altitudeM } of places.slice(0, 5)) expect(altitudeM).toBeGreaterThan(1000);
  });

  it('are not a long climb for parents', () => {
    const parents = { month: 10, likes: 'spiritual', company: 'parents', travellers: 4 };
    for (const { effort } of placesOf(parents).slice(0, 5)) expect(effort).toBeLessThan(3);
  });

  it('change with the hotel', () => {
    const count = (hotel: string) => placesOf({ hotel, travellers: 2 }).length;
    expect(count('budget')).toBeGreaterThan(count('mid'));
    expect(count('mid')).toBeGreaterThan(count('expensive'));
  });

  it('hear the own words', () => {
    expect(top({ month: 12, budget: 25000, wish: 'tigers' }, 1)[0]).toMatch(
      /ranthambore|corbett|kanha/,
    );
    const inKerala = { month: 12, budget: 40000, wish: 'somewhere in Kerala' };
    for (const { state } of placesOf(inKerala).slice(0, 3)) expect(state).toBe('Kerala');
    expect(placesOf({ wish: 'not Manali' }).map(({ id }) => id)).not.toContain('manali');
    const noFlights = findMatches(plan({ from: 'chennai', wish: 'no flights' })).ranked;
    expect(noFlights.length).toBeGreaterThan(5);
    for (const { trip } of noFlights) expect(trip.mode).not.toBe('flight');
  });

  it('put what they tapped above what the app read', () => {
    const { interests, dislikes } = readWishes(plan({ likes: 'beach', wish: 'no beaches' }));
    expect(interests).toEqual(['beach']);
    expect(dislikes).toEqual([]);
  });
});

describe('when nothing fits', () => {
  it('shows the closest trip, and only then', () => {
    const { ranked, closest } = findMatches(plan({ budget: 1000, likes: 'beach' }));
    expect(ranked).toEqual([]);
    expect(closest?.place.offers.beach).toBeDefined();
    expect(closest?.overBudget).toBe(true);
    expect(findMatches(plan({})).closest).toBeNull();
  });
});

describe('the budget question', () => {
  it('counts more places for more money, and the same ones as the answer', () => {
    const query = plan({ likes: 'mountain', hotel: 'mid', travellers: 2, area: 'india' });
    const amounts = BUDGETS.india;
    const counts = countPlaces(query, amounts);
    expect([...counts].sort((a, b) => a - b)).toEqual(counts);
    amounts.forEach((budget, index) => {
      const { ranked } = findMatches({ ...query, budget });
      const byRoad = ranked.filter(({ trip }) => trip.mode !== 'car');
      expect(Math.abs(byRoad.length - counts[index])).toBeLessThanOrEqual(1);
    });
  });
});

describe('a little more', () => {
  it('opens a new place, and the change really opens it', () => {
    const tight = plan({ days: 3, budget: 5000, likes: 'snow' });
    const { ranked } = findMatches(tight);
    const openings = findOpenings(tight, ranked);
    expect(openings.length).toBeGreaterThan(0);
    for (const { change, trip } of openings) {
      const places = findMatches({ ...tight, ...change }).ranked.map((match) => match.trip.place);
      expect(places).toContain(trip.place);
      expect(ranked.map((match) => match.trip.place)).not.toContain(trip.place);
    }
  });
});

describe('one place', () => {
  it('has the same score and price as in the list', () => {
    const query = plan({ likes: 'snow', hotel: 'mid', travellers: 2 });
    const [first] = findMatches(query).ranked;
    const { best } = planFor(readPlan(planParams(query)), first.trip.place)!;
    expect(best.cost).toBe(first.trip.cost);
    expect(matchFor(query, best).score).toBeCloseTo(first.score);
  });
});

describe('looking up the routes before they are needed', () => {
  /** Runs everything that waits, and counts how often the work stopped for a moment. */
  function finish() {
    let pauses = 0;
    while (jest.getTimerCount() > 0) {
      jest.advanceTimersToNextTimer();
      pauses += 1;
    }
    return pauses;
  }
  beforeEach(() => jest.useFakeTimers({ doNotFake: ['performance'] }));
  afterEach(() => jest.useRealTimers());

  it('works in small parts, and then every search is quick', () => {
    const answers = { from: 'jaipur', month: 11, travellers: 3 };
    prepareMatches(plan(answers));
    expect(finish()).toBeGreaterThan(2);
    const start = performance.now();
    for (const hotel of ['budget', 'mid', 'expensive']) findMatches(plan({ ...answers, hotel }));
    const quick = performance.now() - start;
    const slowStart = performance.now();
    findMatches(plan({ ...answers, month: 9 }));
    expect(quick).toBeLessThan(performance.now() - slowStart);
  });

  it('stops when the person goes away', () => {
    const stop = prepareMatches(plan({ from: 'kochi', month: 10 }));
    jest.advanceTimersToNextTimer();
    stop();
    expect(finish()).toBe(0);
  });
});
