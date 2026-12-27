import { network } from '@/data/network';

import { getSystemPrompt, readAnswer } from '../askPrompt';

const EMPTY = {
  from: null,
  to: null,
  otherTo: null,
  month: null,
  travellers: null,
  filter: null,
  budget: null,
  days: null,
  tag: null,
  area: null,
};
const read = (answer: object) => readAnswer(network, { ...EMPTY, ...answer });

describe('readAnswer', () => {
  it('reads a trip', () => {
    expect(read({ kind: 'trip', from: 'Delhi', to: 'leh', month: 7, filter: 'price' })).toEqual({
      kind: 'trip',
      from: 'delhi',
      to: 'leh',
      month: 7,
      travellers: null,
      filter: 'price',
    });
  });

  it('refuses a trip to a place we do not have', () => {
    expect(read({ kind: 'trip', to: 'pune' })).toBeNull();
    expect(read({ kind: 'trip' })).toBeNull();
    // Delhi is a start, not a destination.
    expect(read({ kind: 'trip', to: 'delhi' })).toBeNull();
  });

  it('drops numbers that are out of range', () => {
    expect(read({ kind: 'budget', budget: -5, days: 900, month: 14, travellers: 40 })).toEqual({
      kind: 'budget',
      from: null,
      month: null,
      travellers: null,
      budget: null,
      days: null,
      tag: null,
      area: null,
    });
  });

  it('says which place we do not cover, the destination first', () => {
    expect(read({ kind: 'trip', otherTo: ' Pune ' })).toEqual({
      kind: 'notCovered',
      place: 'Pune',
      end: 'to',
    });
    expect(read({ kind: 'trip', to: 'leh', from: 'Kasol' })).toEqual({
      kind: 'notCovered',
      place: 'Kasol',
      end: 'from',
    });
    expect(read({ kind: 'trip', from: 'Kasol', otherTo: 'Pune' })).toMatchObject({
      place: 'Pune',
    });
  });

  it('never says that we do not cover a place we have', () => {
    expect(read({ kind: 'trip', from: 'New Delhi', otherTo: 'Manali' })).toMatchObject({
      kind: 'trip',
      from: 'delhi',
      to: 'manali',
    });
    expect(read({ kind: 'trip', to: 'leh', otherTo: 'Ladakh' })).toMatchObject({ to: 'leh' });
  });

  it('knows every city in the list as a start, also by an old name', () => {
    expect(read({ kind: 'trip', to: 'leh', from: 'Bombay' })).toMatchObject({ from: 'mumbai' });
    expect(read({ kind: 'budget', from: 'Pune', days: 3 })).toMatchObject({ from: 'pune' });
    expect(read({ kind: 'trip', to: 'varanasi', from: 'Banaras' })).toEqual({ kind: 'unclear' });
  });

  it('does not take a type of place for a name', () => {
    expect(read({ kind: 'budget', otherTo: 'hills', tag: 'mountain' })).toMatchObject({
      kind: 'budget',
      tag: 'mountain',
    });
    // No answer, so the balancer asks another model.
    expect(read({ kind: 'trip', otherTo: 'the hills' })).toBeNull();
  });

  it('searches the places in a state', () => {
    expect(read({ kind: 'trip', otherTo: 'Himachal', days: 4 })).toMatchObject({
      kind: 'budget',
      days: 4,
      tag: 'mountain',
    });
    expect(read({ kind: 'trip', otherTo: 'Rajasthan' })).toMatchObject({ tag: 'heritage' });
    // Srinagar is the only place we have there.
    expect(read({ kind: 'trip', otherTo: 'Kashmir' })).toMatchObject({
      kind: 'trip',
      to: 'srinagar',
    });
  });

  it('searches the places in a country', () => {
    expect(read({ kind: 'trip', otherTo: 'Nepal' })).toMatchObject({ to: 'kathmandu' });
    expect(read({ kind: 'trip', otherTo: 'Thailand', area: 'abroad' })).toMatchObject({
      kind: 'budget',
      area: 'abroad',
    });
  });

  it('knows when the sentence was not a search', () => {
    expect(read({ kind: 'unclear' })).toEqual({ kind: 'unclear' });
    expect(read({ kind: 'something else' })).toBeNull();
  });

  it('survives an answer that is not an object', () => {
    for (const answer of [null, 'trip', 7, []]) expect(readAnswer(network, answer)).toBeNull();
  });
});

describe('getSystemPrompt', () => {
  it('gives the date in India', () => {
    const lateEveningUtc = new Date('2026-12-31T20:00:00Z');
    expect(getSystemPrompt(network, lateEveningUtc)).toContain('Today is 1 January 2027');
  });
});
