import { network } from '@/data/network';
import { ASK_MAX_LENGTH } from '@/lib/ask';
import { getSchema, getSystemPrompt, readAnswer } from '@/server/askPrompt';
import { createBalancer } from '@/server/balancer';
import { asText, fail, getSignedInUser, readBody } from '@/server/http';
import { keep } from '@/server/keep';
import { createLimiter } from '@/server/limit';

const getBalancer = () =>
  keep('balancer', () => {
    const keys = (process.env.GROQ_API_KEYS ?? '').split(',').map((key) => key.trim());
    return createBalancer({ keys: keys.filter(Boolean) });
  });

/** The free AI quota is small, so one person can't use all of it. */
const getLimiter = () => keep('ask-limiter', () => createLimiter(20, 60 * 60 * 1000));

export async function POST(request: Request) {
  const user = getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');

  const text = asText((await readBody(request))?.text).trim();
  if (!text) return fail(400, 'Describe your trip first');
  if (text.length > ASK_MAX_LENGTH) return fail(400, 'Use a shorter sentence');

  const limiter = getLimiter();
  if (!limiter.isAllowed(user.id)) {
    return fail(429, 'That is a lot of searches. Pick your trip above, or try again in an hour.');
  }
  limiter.count(user.id);

  const answer = await getBalancer().ask({
    system: getSystemPrompt(network, new Date()),
    user: text,
    schemaName: 'search',
    schema: getSchema(network),
    parse: (value) => readAnswer(network, value),
  });
  if (!answer) return fail(503, 'This search is busy right now. Pick your trip above instead.');
  return Response.json(answer.value);
}
