import { network } from '@/data/network';
import { searchBudget } from '@/engine/budget';
import { readPlan, toSearch, WISH_MAX_LENGTH } from '@/lib/plan';
import { askAi } from '@/server/ai';
import { asText, fail, getSignedInUser, readBody } from '@/server/http';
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
  const wish = asText(body.wish).trim().slice(0, WISH_MAX_LENGTH);

  const { trips } = searchBudget(network, toSearch(plan));
  if (trips.length === 0) return Response.json({ picks: [] });

  const answer = await askAi(user.id, {
    system: suggestSystemPrompt,
    user: getSuggestMessage(plan, trips, wish),
    schemaName: 'suggestions',
    schema: getSuggestSchema(trips),
    parse: (value) => readSuggestions(value, trips),
  });
  if ('value' in answer) return Response.json({ picks: answer.value });
  return answer.problem === 'limit'
    ? fail(429, 'That is a lot of searches for one hour')
    : fail(503, 'The AI is busy');
}
