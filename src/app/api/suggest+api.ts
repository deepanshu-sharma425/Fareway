import { network } from '@/data/network';
import { readPlan } from '@/lib/plan';
import { readChoices } from '@/lib/suggest';
import { askAi } from '@/server/ai';
import { fail, getSignedInUser, readBody } from '@/server/http';
import {
  getSuggestMessage,
  getSuggestSchema,
  readSuggestions,
  suggestSystemPrompt,
} from '@/server/suggestPrompt';

export async function POST(request: Request) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');

  const body = await readBody(request);
  if (!body) return fail(400, 'Answer the questions first');
  const plan = readPlan(body);

  const trips = readChoices(network, body.trips);
  if (trips.length === 0) return Response.json({ picks: [] });

  const answer = await askAi(user.id, {
    system: suggestSystemPrompt,
    user: getSuggestMessage(plan, trips),
    schemaName: 'suggestions',
    schema: getSuggestSchema(trips),
    parse: (value) => readSuggestions(value, trips, plan.month),
  });
  if ('value' in answer) return Response.json({ picks: answer.value });
  return answer.problem === 'limit'
    ? fail(429, 'That is a lot of searches for one hour')
    : fail(503, 'The AI is busy');
}
