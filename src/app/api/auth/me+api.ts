import { fail, getAccounts, getSignedInUser } from '@/server/http';

export async function GET(request: Request) {
  const user = await getSignedInUser(request);
  return user ? Response.json({ user }) : fail(401, 'Sign in again');
}

export async function DELETE(request: Request) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');
  await getAccounts().deleteUser(user.id);
  return Response.json({ ok: true });
}
