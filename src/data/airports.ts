import { distanceKm } from '@/engine/geo';
import type { Place } from '@/engine/types';

import { AIRPORT_ROWS } from './cities';

const ABROAD: Record<string, string> = {
  kathmandu: 'KTM',
  bhutan: 'PBH',
  colombo: 'CMB',
  maldives: 'MLE',
  bangkok: 'BKK',
  phuket: 'HKT',
  bali: 'DPS',
  singapore: 'SIN',
  'kuala-lumpur': 'KUL',
  hanoi: 'HAN',
  'da-nang': 'DAD',
  dubai: 'DXB',
  almaty: 'ALA',
  tbilisi: 'TBS',
  mauritius: 'MRU',
};

/** An airport further away than this belongs to another place. */
const MAX_KM = 130;
const TOWN_KM = 50;

/** The three letters that airlines use, such as DEL. null for a place without flights. */
export function airportCode(place: Place): string | null {
  if (!place.hasAirport) return null;
  if (place.entry) return ABROAD[place.id] ?? null;
  const near = AIRPORT_ROWS.map(([code, , lat, lon, rank]) => ({
    code,
    rank,
    km: distanceKm(place, { lat, lon }),
  })).sort((a, b) => a.km - b.km);
  // People in Noida fly from Delhi, and not from the small airport next door.
  const [busiest] = near.filter(({ km }) => km <= TOWN_KM).sort((a, b) => b.rank - a.rank);
  const best = busiest ?? near[0];
  return best.km <= MAX_KM ? best.code : null;
}
