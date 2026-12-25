import { network } from '@/data/network';
import { searchTrip } from '@/engine/searchTrip';

import { needsText, planParams, planText, readPlan, toSearch, withValue } from '../plan';
import { daysText, monthsText, wayText } from '../trip';

describe('readPlan', () => {
  it('reads the answers from an address', () => {
    const params = {
      days: '7',
      tag: 'beach',
      area: 'abroad',
      budget: '60000',
      from: 'jaipur',
      month: '3',
      travellers: '2',
    };
    expect(readPlan(params)).toEqual({
      days: 7,
      tag: 'beach',
      area: 'abroad',
      budget: 60000,
      from: 'jaipur',
      month: 3,
      travellers: 2,
    });
  });

  it('replaces values that make no sense', () => {
    expect(
      readPlan({ days: '99', tag: 'moon', area: ['india'], budget: '-1', from: 'x', month: '4' }),
    ).toEqual({
      days: 5,
      tag: null,
      area: null,
      budget: 10000,
      from: 'delhi',
      month: 4,
      travellers: 1,
    });
  });

  it('survives a link', () => {
    const plan = readPlan({ days: 3, tag: 'mountain', budget: 9000, month: 5 });
    expect(readPlan(planParams(plan))).toEqual(plan);
    expect(planParams(plan)).not.toHaveProperty('area');
    expect(toSearch(plan)).toMatchObject({ tag: 'mountain', area: undefined });
  });
});

describe('texts', () => {
  it('puts the answers in a sentence', () => {
    expect(planText({ days: 1, tag: 'beach', area: 'india' })).toBe('1 day to the beach, in India');
    expect(planText({ days: 5, tag: null, area: null })).toBe(
      '5 days anywhere, in India or abroad',
    );
    expect(needsText({ overBudget: true, tooShort: true })).toBe('more money and more days');
    expect(needsText({ overBudget: false, tooShort: true })).toBe('more days');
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
