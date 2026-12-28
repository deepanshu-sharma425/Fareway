import { runTask } from 'expo-server';

import { checkSignIn, cleanEmail } from '@/lib/account';
import { asText, fail, getAccounts, getSignInLimiter, readBody } from '@/server/http';

export async function POST(request: Request) {
  const body = await readBody(request);
  const form = { email: asText(body?.email), password: asText(body?.password) };
  const errors = checkSignIn(form);
  if (Object.keys(errors).length > 0) return fail(400, 'Check the form', { errors });

  const limiter = getSignInLimiter();
  const id = cleanEmail(form.email);
  if (!(await limiter.take(id)))
    return fail(429, 'Too many tries. Wait 15 minutes, then try again.');

  const session = await getAccounts().signIn(form);
  if (session === 'use-google')
    return fail(401, 'You use Google for this account. Tap the Google button.');
  if (!session) return fail(401, 'The email or password is wrong');
  // The person does not wait for this.
  runTask(() => limiter.clear(id));
  return Response.json(session);
}
