import { runTask } from 'expo-server';

import { checkNewPassword, cleanCode, cleanEmail, CODE_LENGTH } from '@/lib/account';
import { asText, fail, getAccounts, getSignInLimiter, readBody } from '@/server/http';

const WRONG = 'This code is wrong or too old. Ask for a new one.';

/** The code from the email and a new password. Signs the person in. */
export async function POST(request: Request) {
  const body = await readBody(request);
  const email = cleanEmail(asText(body?.email));
  const code = cleanCode(asText(body?.code));
  const password = asText(body?.password);
  const problem = checkNewPassword(password);
  if (problem) return fail(400, 'Check the form', { errors: { password: problem } });
  if (code.length !== CODE_LENGTH || !email) return fail(400, WRONG);

  const limiter = getSignInLimiter();
  if (!(await limiter.take(email)))
    return fail(429, 'Too many tries. Wait 15 minutes, then try again.');
  const session = await getAccounts().finishReset(email, code, password);
  if (!session) return fail(400, WRONG);
  // The person does not wait for this.
  runTask(() => limiter.clear(email));
  return Response.json(session);
}
