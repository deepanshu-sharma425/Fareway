import { readPlace } from '../placePrompt';

const KASOL = {
  found: true,
  name: 'Kasol',
  country: 'India',
  state: 'Himachal Pradesh',
  lat: 32.01,
  lon: 77.31,
  bigCity: 'Mandi',
};
const read = (answer: object) => readPlace({ ...KASOL, ...answer });

describe('readPlace', () => {
  it('finds the nearest city itself', () => {
    expect(readPlace(KASOL)).toEqual({ kind: 'city', name: 'Kasol', city: 'kullu' });
  });

  it('takes the position of a known town from our own list', () => {
    const wrong = { lat: 20, lon: 80, bigCity: null };
    expect(read({ name: 'Mandi', ...wrong })).toEqual({
      kind: 'city',
      name: 'Mandi',
      city: 'mandi',
    });
    expect(read({ name: 'Bombay', state: 'Maharashtra' })).toMatchObject({ name: 'Mumbai' });
    // The one in Bihar, not the larger one.
    expect(read({ name: 'Aurangabad', state: 'Bihar' })).toMatchObject({
      city: 'aurangabad-bihar',
    });
  });

  it('does not believe a position that does not fit the city or the state', () => {
    expect(read({ bigCity: 'Chennai' })).toBeNull();
    expect(read({ bigCity: null })).toBeNull();
    expect(read({ state: 'Rajasthan' })).toBeNull();
    expect(read({ bigCity: 'Nowhere', state: 'Kerala' })).toBeNull();
    expect(read({ lat: 13.1, lon: 80.3 })).toBeNull();
    // Far out at sea
    expect(read({ lat: 12, lon: 88 })).toBeNull();
    expect(read({ lat: 320, lon: 77 })).toBeNull();
    expect(read({ lat: '32', lon: 77 })).toBeNull();
  });

  it('says when a place is in another country', () => {
    expect(read({ name: 'Paris', country: 'France', state: null, lat: 48.8, lon: 2.3 })).toEqual({
      kind: 'abroad',
      name: 'Paris',
    });
    expect(read({ country: null })).toBeNull();
  });

  it('says when the text is not a place', () => {
    expect(readPlace({ found: false, name: null })).toEqual({ kind: 'unknown' });
  });

  it('refuses names that are not names', () => {
    expect(read({ name: '<b>Kasol</b>' })).toBeNull();
    expect(read({ name: 'Go to https://example.com' })).toBeNull();
    expect(read({ name: null })).toBeNull();
    expect(readPlace(null)).toBeNull();
    expect(readPlace('Kasol')).toBeNull();
    expect(readPlace({})).toBeNull();
  });
});
