import { readGroupBody } from '@/lib/group';
import { fail, getGroupLimiter, getGroups, getSignedInUser, readBody } from '@/server/http';

/** Starts a vote between a few trips. */
export async function POST(request: Request) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  const group = readGroupBody(await readBody(request));
  if (!group) return fail(400, 'These trips can not be shared');
  if (!(await getGroupLimiter().take(user.id))) {
    return fail(429, 'That were many votes in one hour. Try again later.');
  }
  return Response.json({ id: await getGroups().create(user.id, group) }, { status: 201 });
}
