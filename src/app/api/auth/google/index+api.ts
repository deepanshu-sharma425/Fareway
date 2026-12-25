import { isAllowedByGoogle, isOurApp } from '@/server/google';
import { asText, fail, getGoogle, getOrigin, isDevelopment, readBody } from '@/server/http';

/** Tells the app whether to show the Google button. */
export function GET() {
  return Response.json({ ready: getGoogle() !== null });
}

export async function POST(request: Request) {
  const google = getGoogle();
  const origin = getOrigin(request);
  // The person who runs the app needs the reason. Everyone else just needs another way in.
  const notReady = (reason: string) =>
    fail(503, isDevelopment() ? reason : 'Google sign-in is off right now. Use your email.');

  if (!google) {
    return notReady(
      'Google sign-in needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local. ' +
        'The steps are in README.md.',
    );
  }
  if (!isAllowedByGoogle(origin)) {
    return notReady(
      `Google does not accept ${origin}. Use localhost, or set APP_ORIGIN to an https address.`,
    );
  }
  const returnTo = asText((await readBody(request))?.returnTo);
  if (!isOurApp(returnTo, origin, isDevelopment())) return fail(400, 'Unknown app address');
  return Response.json(await google.begin(origin, returnTo));
}
