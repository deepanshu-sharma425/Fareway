import { checkSignUp } from '@/lib/account';
import { asText, fail, getAccounts, getSignUpLimiter, readBody } from '@/server/http';

export async function POST(request: Request) {
  const body = await readBody(request);
  const form = {
    name: asText(body?.name),
    email: asText(body?.email),
    password: asText(body?.password),
  };
  const errors = checkSignUp(form);
  if (Object.keys(errors).length > 0) return fail(400, 'Check the form', { errors });

  // Expo's hosting adds this header. On your own computer there is none, and no limit.
  const network = request.headers.get('x-real-ip');
  if (network && !(await getSignUpLimiter().take(network)))
    return fail(429, 'Too many new accounts from your network. Try again in an hour.');

  const session = await getAccounts().signUp(form);
  if (!session) {
    const message = 'This email already has an account. Sign in instead.';
    return fail(409, message, { errors: { email: message } });
  }
  return Response.json(session, { status: 201 });
}
