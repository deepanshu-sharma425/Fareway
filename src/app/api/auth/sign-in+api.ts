import { checkSignIn, cleanEmail } from '@/lib/account';
import { asText, fail, getAccounts, readBody } from '@/server/http';
import { keep } from '@/server/keep';
import { createLimiter } from '@/server/limit';

const getLimiter = () => keep('sign-in-limiter', () => createLimiter(8, 15 * 60 * 1000));

export async function POST(request: Request) {
  const body = await readBody(request);
  const form = { email: asText(body?.email), password: asText(body?.password) };
  const errors = checkSignIn(form);
  if (Object.keys(errors).length > 0) return fail(400, 'Check the form', { errors });

  const limiter = getLimiter();
  const id = cleanEmail(form.email);
  if (!limiter.isAllowed(id)) return fail(429, 'Too many tries. Wait 15 minutes, then try again.');

  // Count before the slow password check, so many requests at once can't slip past the limit.
  limiter.count(id);
  const session = await getAccounts().signIn(form);
  if (session === 'use-google')
    return fail(401, 'You use Google for this account. Tap the Google button.');
  if (!session) return fail(401, 'The email or password is wrong');
  limiter.clear(id);
  return Response.json(session);
}
