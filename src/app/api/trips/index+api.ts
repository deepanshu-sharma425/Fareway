import { network } from '@/data/network';
import { fail, getSignedInUser, getTrips, readBody } from '@/server/http';
import { readTripBody } from '@/server/trips';

export async function GET(request: Request) {
  const user = await getSignedInUser(request);
  return user
    ? Response.json({ trips: await getTrips().list(user.id) })
    : fail(401, 'Sign in again');
}

export async function POST(request: Request) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  const trip = readTripBody(network, await readBody(request));
  if (!trip) return fail(400, 'This trip can not be saved');
  const saved = await getTrips().save(user.id, trip);
  return saved
    ? Response.json({ trip: saved }, { status: 201 })
    : fail(409, 'You have 100 saved trips. Remove one first.');
}
