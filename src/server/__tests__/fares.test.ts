/** @jest-environment node */
import { airportCode } from '@/data/airports';
import { findCity, network } from '@/data/network';

import { findFare, readFare } from '../fares';

const QUERY = { from: 'DEL', to: 'GOI', leaves: '2027-01-15', back: '2027-01-20' };
const FLIGHT = {
  price: 9120,
  departure_at: '2027-01-15T06:10:00+05:30',
  return_at: '2027-01-20T18:00:00+05:30',
  link: '/search/DEL1501GOI20011?t=x',
};

test('reads the first fare that makes sense', () => {
  expect(readFare({ data: [{ ...FLIGHT, price: 0 }, FLIGHT] }, QUERY)).toEqual({
    rupees: 9120,
    leaves: '2027-01-15',
    back: '2027-01-20',
    isOtherDay: false,
    url: 'https://www.aviasales.com/search/DEL1501GOI20011?t=x',
  });
  expect(readFare({ data: [{ ...FLIGHT, link: '//evil.example' }] }, QUERY)).toBeNull();
  expect(readFare({ data: [] }, QUERY)).toBeNull();
  expect(readFare('busy', QUERY)).toBeNull();
});

test('asks for the days first, and then for the whole month', async () => {
  const other = { ...FLIGHT, departure_at: '2027-01-09T06:10:00+05:30' };
  const asked: URLSearchParams[] = [];
  const ask = async (address: unknown, options?: RequestInit) => {
    expect(options?.headers).toEqual({ 'X-Access-Token': 'secret' });
    asked.push(new URL(String(address)).searchParams);
    return Response.json({ data: asked.length === 1 ? [] : [other] });
  };
  const fare = await findFare('secret', QUERY, ask as typeof fetch);
  expect(asked.map((params) => params.get('departure_at'))).toEqual(['2027-01-15', '2027-01']);
  expect(asked[0].get('currency')).toBe('inr');
  expect(fare).toMatchObject({ rupees: 9120, leaves: '2027-01-09', isOtherDay: true });
});

test('shows nothing when the service is down', async () => {
  const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
  const busy = async () => new Response('', { status: 429 });
  expect(await findFare('secret', QUERY, busy as typeof fetch)).toBeNull();
  quiet.mockRestore();
});

test('every place with flights has the code of its airport', () => {
  for (const place of network.places.filter(({ hasAirport }) => hasAirport)) {
    expect([place.id, airportCode(place)]).toEqual([place.id, expect.stringMatching(/^[A-Z]{3}$/)]);
  }
  expect(airportCode(findCity('noida')!)).toBe('DEL');
  expect(airportCode(findCity('mumbai')!)).toBe('BOM');
});
