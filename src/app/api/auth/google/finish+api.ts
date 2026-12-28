import { asText, fail, getGoogle, readBody } from '@/server/http';

export async function POST(request: Request) {
  const body = await readBody(request);
  const session = await getGoogle()?.finish(asText(body?.code), asText(body?.secret));
  if (session === 'password')
    return fail(409, 'This email already has an account. Sign in with your password.');
  return session ? Response.json(session) : fail(401, 'Google sign-in did not work. Try again.');
}
