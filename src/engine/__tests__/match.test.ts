import { searchBudget } from '../budget';
import type { BudgetTrip } from '../budget';
import { hasWord, levelOf, matchTrip, meetsWishes, rankTrips } from '../match';
import type { Wishes } from '../match';
import { gainText, goodMatches, labelPicks, listChanges, pickThree, reorder } from '../pick';
import { getCautions, getReasons, summaryOf } from '../reasons';
import type { Climate, Place } from '../types';
import { hasSnow, pleasant, rainText, weatherIn, weatherText } from '../weather';
import { connection, place } from './testNetwork';

const every = (value: number) => Array.from({ length: 12 }, () => value);
const climate = (high: number, rain = 5): Climate => ({
  high: every(high),
  low: every(high - 10),
  rain: every(rain),
});
const mild = climate(25);

const start = place('home', { lat: 20, lon: 77, roles: ['start'] });
interface Setup {
  hours?: number;
  price?: number;
}
/** One trip from home to this place by train. */
function tripTo(goal: Place, { hours = 6, price = 500 }: Setup = {}, days = 5): BudgetTrip {
  const net = {
    places: [start, goal],
    connections: [
      connection('home', goal.id, { mode: 'train', hours, priceMin: price, priceMax: price }),
    ],
  };
  const { trips, others } = searchBudget(net, { from: 'home', budget: 20000, days, month: 1 });
  return [...trips, ...others][0];
}
const goal = (id: string, overrides: Partial<Place> = {}) =>
  place(id, { lat: 24, lon: 77, climate: mild, ...overrides });

const when = { days: 5, month: 1 } as const;
const wants = (interests: Wishes['interests'], more: Partial<Wishes> = {}): Wishes => ({
  interests,
  ...more,
});
const scoreOf = (trip: BudgetTrip, wishes: Wishes) => matchTrip(trip, wishes, when).score;

const beach = goal('beach', { offers: { beach: [3, 'long white sand'] } });
const fort = goal('fort', {
  offers: { heritage: [3, 'a fort on a rock'], beach: [1, 'a small bay'] },
});

describe('how well a trip fits', () => {
  it('is highest for the place that is best at what they like', () => {
    expect(scoreOf(tripTo(beach), wants(['beach']))).toBeGreaterThan(
      scoreOf(tripTo(fort), wants(['beach'])) + 10,
    );
    const ranked = rankTrips([tripTo(fort), tripTo(beach)], wants(['beach']), when);
    expect(ranked.map(({ trip }) => trip.place.id)).toEqual(['beach', 'fort']);
  });

  it('prefers a place with both wishes to one that is great at one', () => {
    const both = goal('both', { offers: { beach: [2, 'a beach'], quiet: [2, 'few people'] } });
    const wishes = wants(['beach', 'quiet']);
    expect(scoreOf(tripTo(both), wishes)).toBeGreaterThan(scoreOf(tripTo(beach), wishes));
  });

  it('is lower in heat, in heavy rain and out of season', () => {
    const inWeather = (overrides: Partial<Place>) =>
      scoreOf(tripTo({ ...beach, ...overrides }), wants(['beach']));
    const good = inWeather({});
    expect(inWeather({ climate: climate(41) })).toBeLessThan(good - 10);
    expect(inWeather({ climate: climate(27, 600) })).toBeLessThan(good - 10);
    expect(inWeather({ bestMonths: [6] })).toBeLessThan(good);
  });

  it('is lower when most of the holiday is spent on the way', () => {
    const near = scoreOf(tripTo(beach, { hours: 6 }), wants(['beach']));
    expect(scoreOf(tripTo(beach, { hours: 30 }), wants(['beach']))).toBeLessThan(near - 20);
  });

  it('thinks of who goes along', () => {
    const steep = goal('steep', { effort: 3, offers: { spiritual: [3, 'a temple on a peak'] } });
    const flat = goal('flat', { effort: 1, offers: { spiritual: [3, 'a temple by the road'] } });
    const forCompany = (goalPlace: Place, company: Wishes['company']) =>
      scoreOf(tripTo(goalPlace), wants(['spiritual'], { company }));
    expect(forCompany(steep, 'alone')).toBeCloseTo(forCompany(flat, 'alone'));
    expect(forCompany(steep, 'parents')).toBeLessThan(forCompany(flat, 'parents') - 5);

    const forChildren = { ...flat, children: 'boats and ponies' };
    expect(forCompany(forChildren, 'family')).toBeGreaterThan(forCompany(flat, 'family'));
    const high = { ...forChildren, altitudeM: 3500 };
    expect(forCompany(high, 'family')).toBeLessThan(forCompany(forChildren, 'family'));
  });

  it('listens to their own words', () => {
    const trip = tripTo(beach);
    const plain = scoreOf(trip, wants(['beach']));
    expect(scoreOf(trip, wants(['beach'], { wanted: ['beach'] }))).toBeGreaterThan(plain);
    expect(scoreOf(trip, wants([], { dislikes: ['beach'] }))).toBeLessThan(
      scoreOf(trip, wants([])),
    );
    expect(scoreOf(trip, wants(['beach'], { words: ['sand'] }))).toBeGreaterThan(
      scoreOf(trip, wants(['beach'], { words: ['tiger'] })),
    );
    expect(scoreOf(trip, wants(['beach'], { temperature: 'warm' }))).toBeGreaterThan(
      scoreOf(trip, wants(['beach'], { temperature: 'cool' })),
    );
  });

  it('stays between 0 and about 100', () => {
    const awful = tripTo(
      { ...fort, climate: climate(46, 900), effort: 3, altitudeM: 5000 },
      {
        hours: 50,
      },
    );
    const wishes = wants(['beach'], { company: 'parents', dislikes: ['heritage'], isEasy: true });
    expect(scoreOf(awful, wishes)).toBe(0);
    expect(scoreOf(tripTo(beach), wants(['beach']))).toBeLessThanOrEqual(100);
  });
});

describe('what counts as an answer', () => {
  it('needs at least one of the wishes', () => {
    const trip = tripTo(beach);
    expect(meetsWishes(trip, wants(['heritage']), 1)).toBe(false);
    expect(meetsWishes(trip, wants(['heritage', 'beach']), 1)).toBe(true);
    expect(meetsWishes(trip, wants([]), 1)).toBe(true);
    expect(meetsWishes(trip, wants([], { without: ['beach'] }), 1)).toBe(false);
  });

  it('has snow only in the months with snow', () => {
    const trip = tripTo(goal('hill', { offers: { snow: [3, 'ski slopes'] }, snowMonths: [1, 2] }));
    expect(levelOf(trip, 'snow', 1)).toBe(3);
    expect(levelOf(trip, 'snow', 6)).toBe(0);
  });

  it('measures close from the start', () => {
    const level = (lat: number) => levelOf(tripTo(goal('there', { lat })), 'close', 1);
    expect([21, 23.5, 26, 30].map(level)).toEqual([3, 2, 1, 0]);
  });

  it('finds words at the start of a word, and short ones only whole', () => {
    const tea = goal('tea', { about: 'Tigers and tea gardens.' });
    expect(['tiger', 'tea', 'tea garden'].map((word) => hasWord(tea, word))).toEqual([
      true,
      true,
      true,
    ]);
    expect(hasWord(goal('steam', { about: 'A steam engine, and a team.' }), 'tea')).toBe(false);
    expect(hasWord(tea, 'iger')).toBe(false);
  });
});

describe('the three picks', () => {
  const near = goal('near', { offers: { beach: [3, 'sand'] }, lat: 24.1 });
  const twin = goal('twin', { offers: { beach: [3, 'sand'] }, lat: 24.2 });
  const hidden = goal('hidden', { offers: { beach: [2, 'sand'] }, lat: 13, lessKnown: true });
  const trips = [
    tripTo(near, { price: 4000 }),
    tripTo(twin, { price: 3900 }),
    tripTo(goal('cheap', { offers: { beach: [2, 'sand'] }, lat: 16 }), { price: 200 }),
    tripTo(hidden, { price: 3900 }),
  ];
  const ranked = rankTrips(trips, wants(['beach']), when);
  const picks = pickThree(ranked);
  const ids = picks.map(({ trip }) => trip.place.id);

  it('are the best one, a cheaper one and one that fewer people know', () => {
    expect(ids).toHaveLength(3);
    expect(['near', 'twin']).toContain(ids[0]);
    expect(ids.slice(1)).toEqual(['cheap', 'hidden']);
    expect(labelPicks(picks, picks[0], 1)).toEqual(['Best match', 'Costs less', 'Less known']);
  });

  it('are fewer when fewer fit', () => {
    expect(pickThree([])).toEqual([]);
    expect(pickThree(ranked.slice(0, 1))).toHaveLength(1);
  });

  it('change to places that are really cheaper, closer or less known', () => {
    const order = (change: Parameters<typeof reorder>[1]) =>
      reorder(ranked, change, 1).map(({ trip }) => trip.place.id);
    expect(order('cheaper')[0]).toBe('cheap');
    expect(order('lessKnown')).toEqual(['hidden']);
    expect(order('warmer')).toEqual([]);
    expect(order('closer')).toEqual([]);
    expect(listChanges(ranked, 1)).toEqual(['match', 'cheaper', 'lessKnown']);
    const [cheap] = reorder(ranked, 'cheaper', 1);
    expect(gainText(cheap, ranked[0], 'cheaper', 1)).toMatch(/^₹[\d,]+ less$/);
    expect(reorder([], 'match', 1)).toEqual([]);
  });

  it('never offer a cheaper place without what they asked for', () => {
    const noBeach = tripTo(goal('inland', { offers: { beach: [1, 'a pond'] } }), { price: 100 });
    const all = rankTrips([...trips, noBeach], wants(['beach']), when);
    expect(reorder(all, 'cheaper', 1).map(({ trip }) => trip.place.id)).not.toContain('inland');
    expect(pickThree(all).map(({ trip }) => trip.place.id)).not.toContain('inland');
    expect(goodMatches(all)).toHaveLength(trips.length);
  });

  it('may offer anything to someone who asked for nothing', () => {
    const noBeach = tripTo(goal('inland', { offers: { nature: [2, 'a forest'] } }));
    const all = rankTrips([...trips, noBeach], wants([]), when);
    expect(goodMatches(all).map(({ trip }) => trip.place.id)).toContain('inland');
    expect(goodMatches([])).toEqual([]);
  });
});

describe('the reasons', () => {
  const wishes = wants(['beach', 'heritage'], { company: 'parents' });
  const trip = tripTo(fort);
  const reasons = getReasons(matchTrip(trip, wishes, when), wishes, 1, 'January');

  it('name what is there and what is not', () => {
    expect(reasons.map(({ title }) => title)).toEqual([
      'Your wishes',
      'Weather in January',
      'Time',
      'With parents',
      'Money',
    ]);
    expect(reasons[0].text).toBe('Beaches: a small bay. History: a fort on a rock.');
    expect(reasons[1].text).toBe('25° in the day, 15° at night, almost no rain.');
    for (const { score } of reasons) {
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    }
  });

  it('know that snow has its own season', () => {
    const snowy = tripTo(
      goal('snowy', { bestMonths: [5], snowMonths: [1], offers: { snow: [3, 'deep snow'] } }),
    );
    const weatherFor = (interests: Wishes['interests']) =>
      getReasons(matchTrip(snowy, wants(interests), when), wants(interests), 1, 'January')[1].text;
    expect(weatherFor(['snow'])).toMatch(/and snow\. This is the season for snow\.$/);
    expect(weatherFor([])).toMatch(/Not the best time of the year\.$/);
  });

  it('make one sentence for the card, with their wishes first', () => {
    expect(summaryOf(trip, wants(['beach']), 1)).toBe('A small bay, and a fort on a rock.');
    expect(summaryOf(trip, wants([]), 1)).toBe('A fort on a rock, and a small bay.');
    expect(summaryOf(tripTo(goal('empty')), wants([]), 1)).toBe('A made-up place.');
  });

  it('warn before the booking', () => {
    const closed = { months: [], partly: [1 as const], why: 'The park is shut on Wednesdays.' };
    const cautions = getCautions(tripTo({ ...fort, closed, careful: 'Bring water.' }), 1);
    expect(cautions.slice(0, 2)).toEqual(['The park is shut on Wednesdays.', 'Bring water.']);
    // The test trip has a train through the plains of the north.
    const north = goal('north', { lat: 28, lon: 80 });
    expect(getCautions(tripTo(north), 1).join()).toMatch(/fog/);
    expect(getCautions(tripTo(north), 4)).toEqual([]);
  });
});

describe('weather', () => {
  it('reads one month and says it in words', () => {
    const hill = goal('hill', { climate: { ...mild, high: [4, ...every(20).slice(1)] } });
    expect(weatherIn(hill, 1)).toEqual({ high: 4, low: 15, rain: 5 });
    expect(weatherIn(place('none'), 1)).toBeNull();
    expect([5, 40, 100, 200, 500].map(rainText)).toEqual([
      'almost no rain',
      'little rain',
      'some rain',
      'a lot of rain',
      'heavy rain',
    ]);
    expect(weatherText({ high: 3, low: -5, rain: 80 }, true)).toBe(
      '3° in the day, -5° at night, and snow',
    );
    expect(hasSnow(goal('hill', { snowMonths: [1] }), 1)).toBe(true);
  });

  it('is most pleasant when it is mild and dry', () => {
    const score = (high: number, rain: number) => pleasant({ high, low: high - 8, rain });
    expect(score(25, 5)).toBe(1);
    expect(score(44, 5)).toBe(0);
    expect(score(0, 5)).toBe(0);
    expect(score(27, 700)).toBeLessThan(0.2);
  });
});
