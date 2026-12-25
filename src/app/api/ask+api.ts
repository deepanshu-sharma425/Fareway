import { network } from '@/data/network';
import { ASK_MAX_LENGTH } from '@/lib/ask';
import { askAi } from '@/server/ai';
import { getSchema, getSystemPrompt, readAnswer } from '@/server/askPrompt';
import { asText, fail, getSignedInUser, readBody } from '@/server/http';

export async function POST(request: Request) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');

  const text = asText((await readBody(request))?.text).trim();
  if (!text) return fail(400, 'Describe your trip first');
  if (text.length > ASK_MAX_LENGTH) return fail(400, 'Use a shorter sentence');

  const answer = await askAi(user.id, {
    system: getSystemPrompt(network, new Date()),
    user: text,
    schemaName: 'search',
    schema: getSchema(network),
    parse: (value) => readAnswer(network, value),
  });
  if ('value' in answer) return Response.json(answer.value);
  return answer.problem === 'limit'
    ? fail(429, 'That is a lot of searches. Pick your trip above, or try again in an hour.')
    : fail(503, 'This search is busy right now. Pick your trip above instead.');
}
