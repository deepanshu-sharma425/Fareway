import type { Day } from '@/lib/dates';

const ADDRESS = 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates';
const SITE = 'https://www.aviasales.com';
const TIMEOUT_MS = 6000;

export interface FareQuery {
  /** Codes of airports, such as DEL. */
  from: string;
  to: string;
  leaves: Day;
  back: Day;
}

/** The cheapest flight there and back that someone found in the last days, for one person. */
export interface Fare {
  rupees: number;
  leaves: Day;
  back: Day;
  /** The person asked for other days, and this is the cheapest of the month. */
  isOtherDay: boolean;
  url: string;
}

const isDay = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value);

/** null when the answer has no flight in it that makes sense. */
export function readFare(answer: unknown, { leaves, back }: FareQuery): Fare | null {
  const list = (answer as { data?: unknown } | null)?.data;
  if (!Array.isArray(list)) return null;
  for (const item of list as Record<string, unknown>[]) {
    const { price, departure_at: there, return_at: home, link } = item ?? {};
    if (typeof price !== 'number' || price < 500 || price > 1_000_000) continue;
    if (!isDay(there) || !isDay(home) || typeof link !== 'string') continue;
    // The link is a path on their site. Anything else is not theirs.
    if (!link.startsWith('/') || link.startsWith('//')) continue;
    const days = { leaves: there.slice(0, 10), back: home.slice(0, 10) };
    return {
      rupees: Math.round(price),
      ...days,
      isOtherDay: days.leaves !== leaves || days.back !== back,
      url: SITE + link,
    };
  }
  return null;
}

/**
 * Asks Travelpayouts for fares that people found on Aviasales. Without a fare for these days it asks
 * for the whole month. null when there is none, and then the app shows its own estimate alone.
 */
export async function findFare(
  token: string,
  query: FareQuery,
  ask: typeof fetch = fetch,
): Promise<Fare | null> {
  const askFor = async (leaves: string, back: string): Promise<Fare | null> => {
    const params = new URLSearchParams({
      origin: query.from,
      destination: query.to,
      departure_at: leaves,
      return_at: back,
      one_way: 'false',
      direct: 'false',
      sorting: 'price',
      currency: 'inr',
      market: 'in',
      limit: '5',
    });
    const response = await ask(`${ADDRESS}?${params}`, {
      headers: { 'X-Access-Token': token },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Travelpayouts said ${response.status}`);
    return readFare(await response.json(), query);
  };
  try {
    return (
      (await askFor(query.leaves, query.back)) ??
      (await askFor(query.leaves.slice(0, 7), query.back.slice(0, 7)))
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'No answer about fares');
    return null;
  }
}
