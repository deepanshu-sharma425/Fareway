/** @jest-environment node */
import { getNetwork, network } from '@/data/network';
import { searchTrip } from '@/engine/searchTrip';
import { legsOf, routeId } from '@/lib/trip';

import { createAccounts } from '../accounts';
import { createTrips, readTripBody } from '../trips';

import { openTestDb } from './testDb';

const query = { from: 'delhi', to: 'leh', month: 7 as const, travellers: 2 };
const [best, other] = searchTrip(network, query).top.price;
const TRIP = { ...query, route: routeId(best.legs) };

async function setUp() {
  const db = await openTestDb();
  const accounts = createAccounts(db);
  const add = async (email: string) =>
    (await accounts.signUp({ name: 'A', email, password: 'mountain-road' }))!;
  const [asha, kabir] = [await add('asha@example.com'), await add('kabir@example.com')];
  return { accounts, trips: createTrips(db), asha, kabir };
}

describe('saved trips', () => {
  it('saves once, lists the newest first and removes', async () => {
    const { trips, asha, kabir } = await setUp();
    const first = await trips.save(asha.user.id, TRIP);
    expect(await trips.save(asha.user.id, TRIP)).toEqual(first);
    const both = await Promise.all([1, 2].map(() => trips.save(kabir.user.id, TRIP)));
    expect(both[0]).toEqual(both[1]);
    const second = await trips.save(asha.user.id, { ...TRIP, route: routeId(other.legs) });
    expect(await trips.list(asha.user.id)).toEqual([second, first]);

    await trips.remove(asha.user.id, first!.id);
    expect(await trips.list(asha.user.id)).toEqual([second]);
  });

  it('keeps the trips of two people apart', async () => {
    const { trips, asha, kabir } = await setUp();
    const saved = await trips.save(asha.user.id, TRIP);
    expect(await trips.list(kabir.user.id)).toEqual([]);
    await trips.remove(kabir.user.id, saved!.id);
    expect(await trips.list(asha.user.id)).toHaveLength(1);
  });

  it('goes away with the account, and so do the sessions', async () => {
    const { accounts, trips, asha } = await setUp();
    await trips.save(asha.user.id, TRIP);
    await accounts.deleteUser(asha.user.id);
    expect(await accounts.getUser(asha.token)).toBeNull();
    expect(await trips.list(asha.user.id)).toEqual([]);
    const again = { email: 'asha@example.com', password: 'mountain-road' };
    expect(await accounts.signIn(again)).toBeNull();
  });
});

describe('readTripBody', () => {
  it('accepts a real trip and drops extra fields', () => {
    expect(readTripBody({ ...TRIP, user_id: 'x' })).toEqual(TRIP);
  });

  it.each([
    ['an unknown place', { from: 'atlantis' }],
    ['a route that starts in another city', { from: 'pune' }],
    ['a route that ends in another place', { to: 'manali' }],
    ['the same place twice', { to: 'delhi' }],
    ['month 13', { month: 13 }],
    ['half a person', { travellers: 1.5 }],
    ['an unknown connection', { route: 'delhi-moon' }],
    ['no route', { route: '' }],
    ['a route that is not a text', { route: 7 }],
  ])('refuses %s', (_, part) => {
    expect(readTripBody({ ...TRIP, ...part })).toBeNull();
  });
});

it('accepts a trip from a city without checked fares', () => {
  const trip = { from: 'pune', to: 'goa', month: 12 as const, travellers: 1 };
  const { legs } = searchTrip(getNetwork('pune'), trip).top.price[0];
  expect(readTripBody({ ...trip, route: routeId(legs) })).toEqual({
    ...trip,
    route: routeId(legs),
  });
  expect(legsOf(routeId(legs), 'pune')).toEqual(legs);
});

describe('legsOf', () => {
  it('builds the same route again, in both directions', () => {
    for (const trip of [query, { ...query, from: 'leh', to: 'delhi' }]) {
      const { legs } = searchTrip(network, trip).top.mix[0];
      expect(legsOf(routeId(legs), trip.from)).toEqual(legs);
    }
  });

  it('returns null for a route that is not in the data', () => {
    expect(legsOf('delhi-moon', 'delhi')).toBeNull();
    expect(legsOf(TRIP.route, 'varanasi')).toBeNull();
  });
});
