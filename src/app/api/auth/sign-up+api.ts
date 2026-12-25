import { checkSignUp } from '@/lib/account';
import { asText, fail, getAccounts, readBody } from '@/server/http';

export async function POST(request: Request) {
  const body = await readBody(request);
  const form = {
    name: asText(body?.name),
    email: asText(body?.email),
    password: asText(body?.password),
  };
  const errors = checkSignUp(form);
  if (Object.keys(errors).length > 0) return fail(400, 'Check the form', { errors });

  const session = await getAccounts().signUp(form);
  if (!session) {
    const message = 'This email already has an account. Sign in instead.';
    return fail(409, message, { errors: { email: message } });
  }
  return Response.json(session, { status: 201 });
}
