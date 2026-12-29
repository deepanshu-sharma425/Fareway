import type { Area, Company, HotelKind, Month, Place } from '@/engine/types';
import { hasSnow, weatherIn } from '@/engine/weather';

import type { IconName } from './Icon';

/** A drawing for every answer, so people can choose without reading each word. */

export const COMPANY_ICONS: Record<Company, IconName> = {
  alone: 'user',
  couple: 'heart',
  friends: 'users',
  family: 'baby',
  parents: 'home',
};

export const areaIcon = (area: Area | null): IconName =>
  area === 'india' ? 'landmark' : area === 'abroad' ? 'globe' : 'compass';

/** One, two or three beds would look like the number of rooms. */
export const HOTEL_ICONS: Record<HotelKind, IconName> = {
  budget: 'moon',
  mid: 'hotel',
  expensive: 'bed',
};

/** The seasons of most of India. The mountains and the south differ, and the trips know that. */
const SEASONS = [
  { name: 'Winter', icon: 'snowflake', months: [12, 1, 2] },
  { name: 'Summer', icon: 'sun', months: [3, 4, 5] },
  { name: 'Monsoon', icon: 'rain', months: [6, 7, 8, 9] },
  { name: 'Autumn', icon: 'leaf', months: [10, 11] },
] as const satisfies readonly { name: string; icon: IconName; months: readonly Month[] }[];

export const seasonOf = (month: Month) =>
  SEASONS.find(({ months }) => (months as readonly Month[]).includes(month))!;

/** Winter is no snow in Goa. */
export const weatherIcon = (place: Place, month: Month): IconName => {
  if (hasSnow(place, month)) return 'snowflake';
  return (weatherIn(place, month)?.rain ?? 0) >= 150 ? 'rain' : 'sun';
};
