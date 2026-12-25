import { getGoogle, getOrigin } from '@/server/http';

/** Google sends the browser here after the person picked an account. */
export async function GET(request: Request) {
  const origin = getOrigin(request);
  const google = getGoogle();
  const next = google
    ? await google.callback(origin, new URL(request.url).searchParams)
    : `${origin}/google?error=failed`;
  return new Response(null, {
    status: 302,
    headers: { Location: next, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
}
