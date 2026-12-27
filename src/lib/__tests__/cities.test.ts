import { CITIES, findCity, getNetwork, hasCheckedFares, network } from '@/data/network';
import { checkData } from '@/engine/checkData';
import { distanceKm } from '@/engine/geo';
import { searchTrip } from '@/engine/searchTrip';
import type { Month } from '@/engine/types';

import { cityText, findByName, nearestCity, POPULAR, searchCities } from '../cities';

const found = (text: string) => searchCities(text).map(({ name }) => name);

describe('the list of cities', () => {
  it('has every popular city, and no id twice', () => {
    expect(POPULAR).toHaveLength(20);
    expect(CITIES.length).toBeGreaterThan(1000);
    expect(new Set(CITIES.map(({ place }) => place.id)).size).toBe(CITIES.length);
  });

  it('keeps our own places, so their checked fares are used', () => {
    for (const { id, entry } of network.places) {
      expect(findCity(id)).toBe(entry ? null : network.places.find((place) => place.id === id));
    }
  });

  it('finds a city by the start of its name, by an old name and by a short one', () => {
    expect(found('pun')[0]).toBe('Pune');
    expect(found('  MUMBAI ')).toContain('Mumbai');
    expect(found('ban')[0]).toBe('Bengaluru');
    expect(findByName('Bombay')?.id).toBe('mumbai');
    expect(findByName('port blair')?.id).toBe('port-blair');
    expect(found('gurgaon')).toEqual(['Gurugram']);
    expect(found('')).toEqual([]);
    expect(found('12')).toEqual([]);
    expect(findByName('')).toBeNull();
    expect(findByName('Kasol')).toBeNull();
  });

  it('tells two cities with the same name apart', () => {
    const both = searchCities('aurangabad', 2).map(cityText);
    expect(both).toEqual(['Aurangabad, Maharashtra', 'Aurangabad, Bihar']);
    // There is a Bali in West Bengal too.
    expect(findByName('bali')?.state).toBe('West Bengal');
  });

  it('finds the nearest city', () => {
    expect(nearestCity({ lat: 18.53, lon: 73.85 })).toMatchObject({ city: { id: 'pune' } });
    expect(nearestCity({ lat: 48.8, lon: 2.3 }).km).toBeGreaterThan(5000);
  });
});

describe('getNetwork', () => {
  const START = ['mumbai', 'chennai', 'guwahati', 'kota', 'noida', 'varanasi', 'leh', 'port-blair'];

  it('changes nothing for the cities with checked fares', () => {
    for (const id of ['delhi', 'jaipur', 'chandigarh', 'nowhere']) {
      expect(getNetwork(id)).toBe(network);
    }
    expect(hasCheckedFares('delhi')).toBe(true);
    expect(hasCheckedFares('mumbai')).toBe(false);
  });

  it.each(START)('gives %s sound data and a way to every place', (from) => {
    const { places, connections, maxLegs } = getNetwork(from);
    const asStart = places.map((place) =>
      place.id === from ? { ...place, roles: [...place.roles, 'start' as const] } : place,
    );
    const { errors } = checkData({ places: asStart, connections, maxLegs }, new Date('2026-12-27'));
    expect(errors).toEqual([]);
  });

  it.each(START)('marks every fare from %s as an estimate', (from) => {
    const checked = new Set(network.connections);
    const own = getNetwork(from).connections.filter((connection) => !checked.has(connection));
    expect(own.length).toBeGreaterThan(15);
    for (const connection of own) {
      expect(connection.status).toBe('estimate');
      expect(connection.source).toMatch(/^Estimate: /);
      expect(connection.from).toBe(from);
    }
  });

  it('never promises a trip without changes when nobody checked it', () => {
    const query = { from: 'pune', to: 'varkala', month: 12 as const, travellers: 1 };
    const { top } = searchTrip(getNetwork('pune'), query);
    const train = top.price.find(({ legs }) => legs.length === 1)!;
    expect(train.legs[0].connection.mode).toBe('train');
    const texts = [...train.pros, ...train.cons].map(({ text }) => text);
    expect(texts).not.toContain('No changes');
    expect(texts).toContain('It can need one more change on the way');
  });

  it('never replaces a checked fare', () => {
    const pairs = network.connections
      .filter(({ from, to }) => [from, to].includes('varanasi'))
      .map(({ from, to, mode }) => [from, to, mode].join());
    const own = getNetwork('varanasi').connections.slice(network.connections.length);
    for (const { from, to, mode } of own) {
      expect(pairs).not.toContain([from, to, mode].join());
      expect(pairs).not.toContain([to, from, mode].join());
    }
  });

  it('starts people near Delhi from Delhi, a little later and for a little more', () => {
    const search = (from: string) =>
      searchTrip(getNetwork(from), { from, to: 'manali', month: 10, travellers: 1 }).top.price[0];
    const [delhi, noida] = [search('delhi'), search('noida')];
    expect(noida.legs[0].connection.label).toMatch(/from Delhi$/);
    expect(noida.totals.price).toBeGreaterThan(delhi.totals.price);
    expect(noida.totals.price).toBeLessThan(delhi.totals.price + 500);
    expect(noida.totals.hours).toBeGreaterThan(delhi.totals.hours);
    expect(noida.totals.hours).toBeLessThan(delhi.totals.hours + 3);
  });

  it('calls a place close when it is close to this city', () => {
    const close = (from: string) =>
      getNetwork(from)
        .places.filter(({ tags }) => tags.includes('weekend'))
        .map(({ id }) => id);
    expect(close('mumbai')).toContain('goa');
    expect(close('mumbai')).not.toContain('mussoorie');
    expect(close('chennai').length).toBeGreaterThanOrEqual(3);
  });

  it('warns about the winter road to Kashmir', () => {
    const [bus] = getNetwork('ludhiana').connections.filter(
      ({ from, to, mode }) => from === 'ludhiana' && to === 'srinagar' && mode === 'bus',
    );
    expect(bus.riskyMonths).toContain(1 as Month);
  });

  it('keeps estimated fares close to the checked ones', () => {
    // The same formulas for a city next to Delhi must give about the checked price from Delhi.
    const { place: meerut } = CITIES.find(({ place }) => place.id === 'meerut')!;
    const delhi = findCity('delhi')!;
    expect(distanceKm(meerut, delhi)).toBeLessThan(80);
    const average = (from: string, to: string, label: RegExp) => {
      const [found] = getNetwork(from).connections.filter(
        (item) =>
          label.test(item.label) && [item.from, item.to].sort().join() === [from, to].sort().join(),
      );
      return (found.priceMin + found.priceMax) / 2;
    };
    for (const [to, label] of [
      ['goa', /3AC/],
      ['varanasi', /3AC/],
      ['goa', /flight/],
      ['udaipur', /flight/],
      ['bangkok', /flight/],
    ] as const) {
      const ratio = average('meerut', to, label) / average('delhi', to, label);
      expect(ratio).toBeGreaterThan(0.75);
      expect(ratio).toBeLessThan(1.35);
    }
  });
});
