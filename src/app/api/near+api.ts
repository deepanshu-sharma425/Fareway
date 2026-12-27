/**
 * Where the internet connection of this person seems to be. The host works it out from the network
 * address, and we do not keep it. The app only asks when the phone can't tell its own position.
 */
export function GET(request: Request) {
  const read = (name: string) => {
    const text = request.headers.get(`eas-ip-${name}`);
    const value = Number(text);
    return text && Number.isFinite(value) ? value : null;
  };
  const [lat, lon] = [read('latitude'), read('longitude')];
  const spot = lat === null || lon === null ? null : { lat, lon };
  return Response.json({ spot }, { headers: { 'Cache-Control': 'private, no-store' } });
}
