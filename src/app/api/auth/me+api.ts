import { fail, getAccounts, getSignedInUser } from '@/server/http';

export function GET(request: Request) {
  const user = getSignedInUser(request);
  return user ? Response.json({ user }) : fail(401, 'Sign in again');
}

export function DELETE(request: Request) {
  const user = getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  getAccounts().deleteUser(user.id);
  return Response.json({ ok: true });
}
