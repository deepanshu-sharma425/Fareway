import { CITIES, findCity, getNetwork, network } from '@/data/network';
import { checkData } from '@/engine/checkData';
import { distanceKm } from '@/engine/geo';
import { searchTrip } from '@/engine/searchTrip';
import type { Month } from '@/engine/types';

import {
  cityText,
  findByName,
  findDestinations,
  nearestCity,
  POPULAR,
  searchCities,
} from '../cities';
import { DESTINATIONS } from '../trip';

const found = (text: string) => searchCities(text).map(({ name }) => name);

describe('the list of cities', () => {
  it('has every popular city, and no id twice', () => {
    expect(POPULAR).toHaveLength(20);
    expect(CITIES.length).toBeGreaterThan(1000);
    expect(new Set(CITIES.map(({ place }) => place.id)).size).toBe(CITIES.length);
  });

  it('keeps our own places, so their checked fares are used', () => {
    for (const place of network.places) {
      // A valley like Tirthan is no city to start from, and neither is a place abroad.
      expect([place, null]).toContain(findCity(place.id));
      if (place.entry) expect(findCity(place.id)).toBeNull();
    }
    for (const id of ['delhi', 'jaipur', 'chandigarh', 'varanasi', 'leh', 'kochi'])
      expect(findCity(id)).not.toBeNull();
  });

  it('finds a place to go to by its name, its state and an old name', () => {
    const goals = (text: string) => findDestinations(text, DESTINATIONS).map(({ name }) => name);
    expect(goals('blair')).toEqual(['Port Blair']);
    expect(goals('portbl')).toEqual(['Port Blair']);
    expect(goals('Kashi')).toEqual(['Varanasi']);
    expect(goals('kerala').length).toBeGreaterThanOrEqual(5);
    expect(goals('thai')).toEqual(expect.arrayContaining(['Phuket', 'Bangkok']));
    expect(goals('xyz')).toEqual([]);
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

  it('keeps every checked fare for the cities that have them', () => {
    expect(getNetwork('nowhere')).toBe(network);
    for (const id of ['delhi', 'jaipur', 'chandigarh']) {
      const { connections } = getNetwork(id);
      expect(connections.slice(0, network.connections.length)).toEqual(network.connections);
      const own = connections.slice(network.connections.length);
      const checked = network.connections.filter(({ status }) => status === 'checked');
      const ends = new Set(checked.flatMap(({ from, to }) => [from, to]));
      for (const { from, to, fromDistance } of own) {
        expect(from).toBe(id);
        expect(fromDistance).toBe(true);
        expect(ends).not.toContain(to);
      }
    }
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
