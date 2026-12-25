import { asText, fail, getGoogle, readBody } from '@/server/http';

export async function POST(request: Request) {
  const body = await readBody(request);
  const session = await getGoogle()?.finish(asText(body?.code), asText(body?.secret));
  return session ? Response.json(session) : fail(401, 'Google sign-in did not work. Try again.');
}
