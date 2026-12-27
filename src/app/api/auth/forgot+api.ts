import { checkSignIn, cleanEmail } from '@/lib/account';
import { codeEmail, getMailer } from '@/server/email';
import {
  asText,
  fail,
  getAccounts,
  getCodeLimiter,
  getCodeNetworkLimiter,
  readBody,
} from '@/server/http';

/** The sign-in page only shows the link when emails can be sent. */
export const GET = () => Response.json({ ready: getMailer() !== null });

/** Sends a code. The answer is the same for an email without an account. */
export async function POST(request: Request) {
  const send = getMailer();
  if (!send) return fail(503, 'Emails do not work at the moment. Try again later.');
  const body = await readBody(request);
  const email = asText(body?.email);
  const { email: problem } = checkSignIn({ email, password: 'not asked' });
  if (problem) return fail(400, 'Check the form', { errors: { email: problem } });

  const network = request.headers.get('x-real-ip');
  const isAllowed =
    (!network || (await getCodeNetworkLimiter().take(network))) &&
    (await getCodeLimiter().take(cleanEmail(email)));
  if (!isAllowed) return fail(429, 'Too many codes. Wait 30 minutes, then try again.');

  const reset = await getAccounts().startReset(email);
  if (reset) {
    const { user, code } = reset;
    const language = body?.language === 'hi' ? 'hi' : 'en';
    const isSent = await send({
      to: { name: user.name, email: user.email },
      ...codeEmail(language, user.name.split(' ')[0], code),
    });
    if (!isSent) return fail(503, 'Emails do not work at the moment. Try again later.');
  }
  return Response.json({ ok: true });
}
