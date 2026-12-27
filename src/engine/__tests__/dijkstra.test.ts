import { cheapestTicket } from '../dijkstra';
import { buildGraph, listRoutes } from '../listRoutes';
import { getTotals } from '../totals';
import type { Mode, Network } from '../types';
import { connection, network, place } from './testNetwork';

/** Cheapest ticket in the full list, with no leg limit and no detour rule. */
function cheapestInList(net: Network, from: string, to: string, travellers: number) {
  const routes = listRoutes(buildGraph(net.places, net.connections), from, to, {
    maxLegs: Infinity,
  });
  return routes.length === 0
    ? null
    : Math.min(...routes.map((route) => getTotals(route, travellers).ticketPrice));
}

/** A small random generator with a seed, so a failing test fails again in the same way. */
function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function randomNetwork(seed: number): Network {
  const random = randomFrom(seed);
  const modes: Mode[] = ['bus', 'train', 'flight', 'taxi', 'car'];
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const connections = Array.from({ length: 11 }, (_, index) => {
    const from = Math.floor(random() * ids.length);
    const to = (from + 1 + Math.floor(random() * (ids.length - 1))) % ids.length;
    const mode = modes[Math.floor(random() * modes.length)];
    const priceMin = Math.floor(random() * 1000);
    return connection(ids[from], ids[to], {
      id: `${index}`,
      mode,
      priceMin,
      priceMax: priceMin + Math.floor(random() * 500),
      priceFor: mode === 'taxi' || mode === 'car' ? 'vehicle' : 'person',
      seats: 4,
      oneWay: random() < 0.3,
    });
  });
  return { places: ids.map((id) => place(id)), connections };
}

test('finds the cheapest ticket on the test network', () => {
  const graph = buildGraph(network.places, network.connections);
  const result = cheapestTicket(graph, 'city', 'peak', 1);
  expect(result?.price).toBe(cheapestInList(network, 'city', 'peak', 1));
  expect(result?.route.map((leg) => leg.to.id)).toEqual(['junction', 'valley', 'peak']);
});

test('returns null when there is no way there', () => {
  const graph = buildGraph([place('a'), place('b')], []);
  expect(cheapestTicket(graph, 'a', 'b', 1)).toBeNull();
});

test('matches the full list on 200 random networks', () => {
  let reachable = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const net = randomNetwork(seed);
    const travellers = (seed % 5) + 1;
    const expected = cheapestInList(net, 'a', 'f', travellers);
    const graph = buildGraph(net.places, net.connections);
    const actual = cheapestTicket(graph, 'a', 'f', travellers);
    if (expected === null) {
      expect(actual).toBeNull();
    } else {
      reachable++;
      expect(actual?.price).toBeCloseTo(expected, 6);
    }
  }
  expect(reachable).toBeGreaterThan(100); // the test must really compare something
});
