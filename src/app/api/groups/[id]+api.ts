import { cleanName } from '@/lib/group';
import { newToken } from '@/server/db';
import { asText, fail, getGroups, getVoteLimiter, readBody } from '@/server/http';

/** The voter proves with a secret of their device that a vote is theirs. */
const isSecret = (value: string) => /^[\w-]{20,64}$/.test(value);
const GONE = 'This vote does not exist any more. Ask your friend for a new link.';

export async function GET(request: Request, { id }: { id: string }) {
  const voter = request.headers.get('x-voter') ?? '';
  const group = await getGroups().find(id, voter);
  if (!group) return fail(404, GONE);
  // A phone has no safe way to make up a secret by itself, so a new device gets one from here.
  return Response.json(isSecret(voter) ? group : { ...group, voter: newToken() });
}

export async function POST(request: Request, { id }: { id: string }) {
  const body = await readBody(request);
  const voter = asText(body?.voter);
  const name = cleanName(body?.name);
  const place = asText(body?.place);
  if (!isSecret(voter) || !place) return fail(400, 'This vote can not be counted');
  if (!name) return fail(400, 'Type your name first');
  if (!(await getVoteLimiter().take(id))) {
    return fail(429, 'There are too many votes at the moment. Try again later.');
  }
  const isCounted = await getGroups().vote(id, voter, name, place);
  if (!isCounted) return fail(404, GONE);
  return Response.json(await getGroups().find(id, voter));
}
