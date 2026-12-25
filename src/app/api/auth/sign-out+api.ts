import { getAccounts, getToken } from '@/server/http';

export function POST(request: Request) {
  const token = getToken(request);
  if (token) getAccounts().signOut(token);
  return Response.json({ ok: true });
}
