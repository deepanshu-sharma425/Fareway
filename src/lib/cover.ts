import { PLACE_PHOTOS } from '@/data/photos';
import type { Month } from '@/engine/types';

import { DESTINATIONS, thisMonth } from './trip';

const DAY_MS = 86_400_000;

/** Photos that still look good when a wide strip is cut out of them. */
const COVERS = [
  'agra',
  'alappuzha',
  'coorg',
  'darjeeling',
  'goa',
  'gokarna',
  'gulmarg',
  'hampi',
  'jaipur',
  'jaisalmer',
  'kanha',
  'khajuraho',
  'leh',
  'manali',
  'munnar',
  'mussoorie',
  'nainital',
  'ooty',
  'pahalgam',
  'rishikesh',
  'shillong',
  'shimla',
  'spiti',
  'srinagar',
  'udaipur',
  'varanasi',
];

/** One place a day, and only places that are at their best in this month. */
export function coverOf(now = new Date(), month: Month = thisMonth()) {
  const places = DESTINATIONS.filter(
    ({ id, bestMonths }) => COVERS.includes(id) && bestMonths.includes(month),
  );
  const place = places[Math.floor(now.getTime() / DAY_MS) % places.length];
  return { photo: PLACE_PHOTOS[place.id], name: place.name };
}
