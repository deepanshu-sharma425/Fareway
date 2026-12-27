import { network } from '@/data/network';
import { searchTrip } from '@/engine/searchTrip';

import { needsText, nightText, planParams, planText, readPlan, toSearch, withValue } from '../plan';
import { daysText, monthsText, wayText } from '../trip';

describe('readPlan', () => {
  it('reads the answers from an address', () => {
    const params = {
      days: '7',
      likes: 'snow,beach,moon',
      company: 'couple',
      hotel: 'mid',
      area: 'abroad',
      budget: '60000',
      from: 'jaipur',
      month: '3',
      travellers: '2',
      wish: '  no flights ',
    };
    expect(readPlan(params)).toEqual({
      days: 7,
      likes: ['beach', 'snow'],
      company: 'couple',
      hotel: 'mid',
      area: 'abroad',
      budget: 60000,
      from: 'jaipur',
      month: 3,
      travellers: 2,
      wish: 'no flights',
    });
  });

  it('replaces values that make no sense', () => {
    const params = { days: '99', likes: 'moon', area: ['india'], budget: '-1', from: 'x' };
    expect(readPlan({ ...params, month: '4', hotel: 'tent', company: 'cat', wish: ['a'] })).toEqual(
      {
        days: 5,
        likes: [],
        company: null,
        hotel: 'budget',
        area: null,
        budget: 10000,
        from: 'delhi',
        month: 4,
        travellers: 1,
        wish: '',
      },
    );
    expect(readPlan({ wish: 'x'.repeat(500) }).wish).toHaveLength(200);
  });

  it('survives a link', () => {
    const plan = readPlan({
      days: 3,
      likes: 'mountain,food',
      hotel: 'mid',
      budget: 9000,
      month: 5,
    });
    expect(readPlan(planParams(plan))).toEqual(plan);
    expect(planParams(plan)).not.toHaveProperty('area');
    expect(planParams(plan)).not.toHaveProperty('wish');
    expect(toSearch(plan)).toMatchObject({ hotel: 'mid', area: undefined });
  });

  it('still opens links from before', () => {
    expect(readPlan({ tag: 'mountain' }).likes).toEqual(['mountain']);
    expect(readPlan({ tag: 'weekend' }).likes).toEqual(['close']);
  });
});

describe('texts', () => {
  it('puts the answers in a sentence', () => {
    expect(planText({ days: 1, likes: ['beach'], area: 'india' })).toBe(
      '1 day in India, for beaches',
    );
    expect(planText({ days: 5, likes: ['snow', 'quiet'], area: null })).toBe(
      '5 days in India or abroad, for snow and quiet places',
    );
    expect(needsText({ overBudget: true, tooShort: true })).toBe('more money and more days');
    expect(needsText({ overBudget: false, tooShort: true })).toBe('more days');
  });

  it('gives a price range for each kind of hotel, and each costs more than the one before', () => {
    const prices = (['budget', 'mid', 'expensive'] as const).map((hotel) => {
      const text = nightText({ area: 'india', travellers: 2 }, hotel);
      expect(text).toMatch(/^₹[\d,]+ to ₹[\d,]+$/);
      return Number(text.split(' ')[0].replace(/[₹,]/g, ''));
    });
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  it('writes days', () => {
    expect(daysText(3.46)).toBe('3.5 days');
    expect(daysText(1)).toBe('1 day');
    expect(daysText(-2)).toBe('0 days');
  });

  it('writes months as ranges, also over the new year', () => {
    expect(monthsText([10, 11, 12, 1, 2])).toBe('October to February');
    expect(monthsText([2, 3, 10, 11])).toBe('February to March, October to November');
    expect(monthsText([3, 9])).toBe('March, September');
    expect(monthsText([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBe('every month');
  });

  it('puts a new value in its place', () => {
    expect(withValue([5000, 8000], 7500)).toEqual([5000, 7500, 8000]);
    expect(withValue([5000, 8000], 8000)).toEqual([5000, 8000]);
  });
});

describe('wayText', () => {
  const ways = (to: string) =>
    searchTrip(network, { from: 'delhi', to, month: 12, travellers: 1 }).top.mix.map(({ legs }) =>
      wayText(legs),
    );

  it('names the transport that takes most of the time', () => {
    expect(ways('goa')).toContain('flight');
    for (const way of ways('manali')) expect(way).toMatch(/^(flight|train|bus|taxi|your own car)/);
  });

  it('has no train message for another country', () => {
    const query = { from: 'delhi', to: 'bangkok', month: 12, travellers: 1 } as const;
    expect(searchTrip(network, query).trainMessage).toBeNull();
  });
});
