/** @jest-environment node */
import { network } from '@/data/network';
import { searchTrip } from '@/engine/searchTrip';
import { legsOf, routeId } from '@/lib/trip';

import { createAccounts } from '../accounts';
import { openDb } from '../db';
import { createTrips, readTripBody } from '../trips';

const query = { from: 'delhi', to: 'leh', month: 7 as const, travellers: 2 };
const [best, other] = searchTrip(network, query).top.price;
const TRIP = { ...query, route: routeId(best.legs) };

async function setUp() {
  const db = openDb(':memory:');
  const accounts = createAccounts(db);
  const add = async (email: string) =>
    (await accounts.signUp({ name: 'A', email, password: 'mountain-road' }))!;
  const [asha, kabir] = [await add('asha@example.com'), await add('kabir@example.com')];
  return { accounts, trips: createTrips(db), asha, kabir };
}

describe('saved trips', () => {
  it('saves once, lists the newest first and removes', async () => {
    const { trips, asha } = await setUp();
    const first = trips.save(asha.user.id, TRIP);
    expect(trips.save(asha.user.id, TRIP)).toEqual(first);
    const second = trips.save(asha.user.id, { ...TRIP, route: routeId(other.legs) });
    expect(trips.list(asha.user.id)).toEqual([second, first]);

    trips.remove(asha.user.id, first!.id);
    expect(trips.list(asha.user.id)).toEqual([second]);
  });

  it('keeps the trips of two people apart', async () => {
    const { trips, asha, kabir } = await setUp();
    const saved = trips.save(asha.user.id, TRIP);
    expect(trips.list(kabir.user.id)).toEqual([]);
    trips.remove(kabir.user.id, saved!.id);
    expect(trips.list(asha.user.id)).toHaveLength(1);
  });

  it('goes away with the account, and so do the sessions', async () => {
    const { accounts, trips, asha } = await setUp();
    trips.save(asha.user.id, TRIP);
    accounts.deleteUser(asha.user.id);
    expect(accounts.getUser(asha.token)).toBeNull();
    expect(trips.list(asha.user.id)).toEqual([]);
    const again = { email: 'asha@example.com', password: 'mountain-road' };
    expect(await accounts.signIn(again)).toBeNull();
  });
});

describe('readTripBody', () => {
  it('accepts a real trip and drops extra fields', () => {
    expect(readTripBody(network, { ...TRIP, user_id: 'x' })).toEqual(TRIP);
  });

  it.each([
    ['an unknown place', { from: 'pune' }],
    ['the same place twice', { to: 'delhi' }],
    ['month 13', { month: 13 }],
    ['half a person', { travellers: 1.5 }],
    ['an unknown connection', { route: 'delhi-moon' }],
    ['no route', { route: '' }],
    ['a route that is not a text', { route: 7 }],
  ])('refuses %s', (_, part) => {
    expect(readTripBody(network, { ...TRIP, ...part })).toBeNull();
  });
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
