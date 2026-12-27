import { PLACE_MAX_LENGTH } from '@/lib/place';
import { askAi } from '@/server/ai';
import { asText, fail, getSignedInUser, readBody } from '@/server/http';
import { placeSchema, placeSystemPrompt, readPlace } from '@/server/placePrompt';

/** Finds the nearest city for a place that is not in the app's own list. */
export async function POST(request: Request) {
  const user = await getSignedInUser(request);
  if (!user) return fail(401, 'Sign in again');

  const text = asText((await readBody(request))?.text).trim();
  if (!text) return fail(400, 'Type a place first');
  if (text.length > PLACE_MAX_LENGTH) return fail(400, 'Use a shorter name');

  const answer = await askAi(user.id, {
    system: placeSystemPrompt,
    user: text,
    schemaName: 'place',
    schema: placeSchema,
    parse: readPlace,
  });
  if ('value' in answer) return Response.json(answer.value);
  return answer.problem === 'limit'
    ? fail(429, 'That is a lot of searches. Pick the nearest city from the list instead.')
    : fail(503, 'The AI is busy right now. Pick the nearest city from the list instead.');
}
