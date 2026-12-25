import { checkData } from '../checkData';
import type { Connection } from '../types';
import { connection, network, place, places } from './testNetwork';

const today = new Date('2026-12-25');
const errorsFor = (extra: Connection) =>
  checkData({ places, connections: [...network.connections, extra] }, today).errors;

test('the test network is clean', () => {
  expect(checkData(network, today)).toEqual({ errors: [], warnings: [] });
});

const taxi = (overrides: Partial<Connection>) =>
  connection('city', 'junction', { mode: 'taxi', id: 'x', ...overrides });

test.each<[string, Connection, string]>([
  ['an unknown place', connection('city', 'mars', { id: 'x' }), 'x: unknown place "mars"'],
  ['a minimum above the maximum', taxi({ priceMin: 200 }), 'x: minimum price is above the maximum'],
  ['missing months', taxi({ openMonths: [], closedReason: 'Snow' }), 'x: open months are missing'],
  [
    'a closure without a reason',
    taxi({ openMonths: [6] }),
    'x: closed or risky months need a reason',
  ],
  ['an impossible speed', taxi({ hours: 1 }), 'x: 222 km/h is impossible for a taxi'],
  [
    'a vehicle without seats',
    taxi({ priceFor: 'vehicle' }),
    'x: a vehicle price needs the number of seats',
  ],
  [
    '"checked" without a link',
    taxi({ source: 'My guess' }),
    'x: "checked" needs a link as its source',
  ],
])('reports %s', (_, extra, message) => {
  expect(errorsFor(extra)).toEqual([message]);
});

test('reports duplicates', () => {
  const [first] = network.connections;
  expect(errorsFor(first)).toEqual([
    'city-junction-train: duplicate connection id',
    'city-junction train "Test train": listed twice',
  ]);
});

test('reports a place that a start city can never reach', () => {
  const net = { ...network, places: [...places, place('island')] };
  expect(checkData(net, today).errors).toEqual(['island: can never be reached from city']);
});

test('warns about anything not checked for 180 days', () => {
  const later = new Date('2027-07-01');
  const { errors, warnings } = checkData(network, later);
  expect(errors).toEqual([]);
  expect(warnings).toHaveLength(network.connections.length);
  expect(warnings[0]).toBe('city-junction-train: not checked for 212 days');
});
