import { airportCode } from '@/data/airports';
import { findCity, network } from '@/data/network';
import { readDay } from '@/lib/dates';
import { findFare } from '@/server/fares';
import { fail, getFareLimiter, getSignedInUser } from '@/server/http';

/** A fare that someone found lately for this flight. Without a token there is never one. */
export async function GET(request: Request) {
  const token = process.env.TRAVELPAYOUTS_TOKEN?.trim();
  if (!token) return Response.json({ fare: null });
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');

  const { searchParams } = new URL(request.url);
  const airportOf = (id: string | null) => {
    const place = network.places.find((item) => item.id === id) ?? findCity(id);
    return place ? airportCode(place) : null;
  };
  const from = airportOf(searchParams.get('from'));
  const to = airportOf(searchParams.get('to'));
  const leaves = readDay(searchParams.get('leaves'));
  const back = readDay(searchParams.get('back'));
  if (!from || !to || from === to || !leaves || !back || back < leaves) {
    return fail(400, 'There is no such flight');
  }
  if (!(await getFareLimiter().take(user.id))) return Response.json({ fare: null });
  const fare = await findFare(token, { from, to, leaves, back });
  return Response.json({ fare });
}
