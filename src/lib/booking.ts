import type { Leg, Place } from '@/engine/types';

import type { Day, LegDays } from './dates';

export interface BookingLink {
  site: string;
  url: string;
}

/**
 * Where to buy the ticket for one leg. Fareway sells nothing. IRCTC and redBus open on their first
 * page, because their searches need a date and their own codes for each station.
 */
export function ticketLink(
  { connection, from, to }: Leg,
  days: LegDays | null = null,
): BookingLink | null {
  switch (connection.mode) {
    case 'flight': {
      const on = days ? ` on ${days.leaves} through ${days.back}` : '';
      const search = encodeURIComponent(`Flights from ${from.name} to ${to.name}${on}`);
      return {
        site: 'Google Flights',
        url: `https://www.google.com/travel/flights?q=${search}`,
      };
    }
    case 'train':
      return { site: 'IRCTC', url: 'https://www.irctc.co.in/nget/train-search' };
    case 'bus':
      return { site: 'redBus', url: 'https://www.redbus.in/' };
    default:
      return null;
  }
}

/** Google has no address for a search with dates, but Booking.com has one. */
export function hotelLink(
  { name, state }: Place,
  stay: { checkIn: Day; checkOut: Day; travellers: number } | null = null,
): BookingLink {
  const where = name === state ? name : `${name}, ${state}`;
  if (stay) {
    const params = new URLSearchParams({
      ss: where,
      checkin: stay.checkIn,
      checkout: stay.checkOut,
      group_adults: String(stay.travellers),
      no_rooms: String(Math.ceil(stay.travellers / 2)),
    });
    return { site: 'Booking.com', url: `https://www.booking.com/searchresults.html?${params}` };
  }
  const search = encodeURIComponent(`hotels in ${where}`);
  return { site: 'Google Hotels', url: `https://www.google.com/travel/search?q=${search}` };
}
