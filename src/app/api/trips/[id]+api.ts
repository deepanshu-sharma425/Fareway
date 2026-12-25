import { fail, getSignedInUser, getTrips } from '@/server/http';

export async function DELETE(request: Request, { id }: Record<string, string>) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  await getTrips().remove(user.id, id);
  return Response.json({ ok: true });
}
