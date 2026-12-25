import { getAccounts, getToken } from '@/server/http';

export async function POST(request: Request) {
  const token = getToken(request);
  if (token) await getAccounts().signOut(token);
  return Response.json({ ok: true });
}
