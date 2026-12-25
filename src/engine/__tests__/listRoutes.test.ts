import { distanceKm, routeDistanceKm } from '../geo';
import { dropDetours } from '../listRoutes';
import { allRoutes, connection, place, places, routeNames } from './testNetwork';

const [city, , , peak] = places;

test('one degree of latitude is about 111 km', () => {
  expect(distanceKm(place('a', { lat: 28 }), place('b', { lat: 29 }))).toBeCloseTo(111.2, 1);
});

describe('listRoutes', () => {
  test('finds every route', () => {
    expect(routeNames(allRoutes('city', 'peak')).sort()).toEqual([
      'city >bus> valley >bus> peak',
      'city >car> peak',
      'city >flight> peak',
      'city >train> junction >train> valley >bus> peak',
    ]);
  });

  test('never visits a place twice', () => {
    for (const route of allRoutes('city', 'peak')) {
      const visited = [route[0].from.id, ...route.map((leg) => leg.to.id)];
      expect(new Set(visited).size).toBe(visited.length);
    }
  });

  test('respects the leg limit', () => {
    const routes = allRoutes('city', 'peak', 2);
    expect(routes).toHaveLength(3);
    expect(routes.every((route) => route.length <= 2)).toBe(true);
  });

  test('a car never joins other legs', () => {
    const net = {
      places,
      connections: [
        connection('city', 'junction', { mode: 'car', priceFor: 'vehicle', seats: 4 }),
        connection('junction', 'valley'),
        connection('city', 'valley', { mode: 'car', priceFor: 'vehicle', seats: 4 }),
      ],
    };
    expect(routeNames(allRoutes('city', 'valley', 4, net))).toEqual(['city >car> valley']);
  });

  test('works both ways, unless a connection is one-way', () => {
    const twoWay = { places, connections: [connection('city', 'peak')] };
    const oneWay = { places, connections: [connection('city', 'peak', { oneWay: true })] };
    expect(allRoutes('peak', 'city', 4, twoWay)).toHaveLength(1);
    expect(allRoutes('peak', 'city', 4, oneWay)).toHaveLength(0);
  });
});

describe('dropDetours', () => {
  const far = place('far', { lat: 20 });
  const net = {
    places: [...places, far],
    connections: [connection('city', 'peak'), connection('city', 'far'), connection('far', 'peak')],
  };

  test('drops a route that goes far out of the way', () => {
    const routes = allRoutes('city', 'peak', 4, net);
    expect(routes).toHaveLength(2);
    expect(routeNames(dropDetours(routes, city, peak))).toEqual(['city >bus> peak']);
  });

  test('keeps the least indirect route if every route is a detour', () => {
    const veryFar = place('veryFar', { lat: 10 });
    const routes = allRoutes('city', 'peak', 4, {
      places: [...net.places, veryFar],
      connections: [
        connection('city', 'far'),
        connection('far', 'peak'),
        connection('city', 'veryFar'),
        connection('veryFar', 'peak'),
      ],
    });
    const kept = dropDetours(routes, city, peak);
    expect(routeNames(kept)).toEqual(['city >bus> far >bus> peak']);
    expect(routeDistanceKm(kept[0])).toBeGreaterThan(1.6 * distanceKm(city, peak) + 100);
  });

  test('returns nothing when there are no routes', () => {
    expect(dropDetours([], city, peak)).toEqual([]);
  });
});
