import { fail, getSignedInUser, getTrips } from '@/server/http';

export function DELETE(request: Request, { id }: Record<string, string>) {
  const user = getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  getTrips().remove(user.id, id);
  return Response.json({ ok: true });
}
