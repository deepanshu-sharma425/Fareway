import { network } from '@/data/network';
import { fail, getSignedInUser, getTrips, readBody } from '@/server/http';
import { readTripBody } from '@/server/trips';

export function GET(request: Request) {
  const user = getSignedInUser(request);
  return user ? Response.json({ trips: getTrips().list(user.id) }) : fail(401, 'Sign in again');
}

export async function POST(request: Request) {
  const user = getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  const trip = readTripBody(network, await readBody(request));
  if (!trip) return fail(400, 'This trip can not be saved');
  const saved = getTrips().save(user.id, trip);
  return saved
    ? Response.json({ trip: saved }, { status: 201 })
    : fail(409, 'You have 100 saved trips. Remove one first.');
}
