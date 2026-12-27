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
  likes: [],
  company: null,
  hotel: null,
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
  });

  it('drops numbers that are out of range', () => {
    const wrong = { likes: ['moon', 7], company: 'cat', hotel: 'tent', area: 'space' };
    expect(
      read({ kind: 'budget', budget: -5, days: 900, month: 14, travellers: 40, ...wrong }),
    ).toEqual({
      kind: 'budget',
      from: null,
      month: null,
      travellers: null,
      budget: null,
      days: null,
      likes: [],
      company: null,
      hotel: null,
      area: null,
    });
    expect(read({ kind: 'budget', likes: 'beach' })).toMatchObject({ likes: [] });
  });

  it('reads what they like, who goes along and the hotel', () => {
    expect(
      read({ kind: 'budget', likes: ['quiet', 'beach'], company: 'couple', hotel: 'mid' }),
    ).toMatchObject({ likes: ['beach', 'quiet'], company: 'couple', hotel: 'mid' });
  });

  it('says which place we do not cover, the destination first', () => {
    expect(read({ kind: 'trip', otherTo: ' Pune ' })).toEqual({
      kind: 'notCovered',
      place: 'Pune',
      end: 'to',
    });
    expect(read({ kind: 'trip', to: 'leh', from: 'Atlantis' })).toEqual({
      kind: 'notCovered',
      place: 'Atlantis',
      end: 'from',
    });
    expect(read({ kind: 'trip', from: 'Atlantis', otherTo: 'Pune' })).toMatchObject({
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
    expect(read({ kind: 'budget', otherTo: 'hills', likes: ['mountain'] })).toMatchObject({
      kind: 'budget',
      likes: ['mountain'],
    });
    // No answer, so the balancer asks another model.
    expect(read({ kind: 'trip', otherTo: 'the hills' })).toBeNull();
  });

  it('searches the places in a state or a country', () => {
    expect(read({ kind: 'trip', otherTo: 'Himachal', days: 4 })).toMatchObject({
      kind: 'budget',
      days: 4,
    });
    expect(read({ kind: 'trip', otherTo: 'Thailand', area: 'abroad' })).toMatchObject({
      kind: 'budget',
      area: 'abroad',
    });
  });

  it('opens the trip when we have only one place there', () => {
    expect(read({ kind: 'trip', otherTo: 'Ladakh' })).toMatchObject({ kind: 'trip', to: 'leh' });
    expect(read({ kind: 'budget', otherTo: 'Meghalaya' })).toMatchObject({ to: 'shillong' });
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
