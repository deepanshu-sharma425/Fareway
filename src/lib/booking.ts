import type { Leg, Place } from '@/engine/types';

export interface BookingLink {
  site: string;
  url: string;
}

/**
 * Where to buy the ticket for one leg. Fareway sells nothing. IRCTC and redBus open on their first
 * page, because their searches need a date and their own codes for each station.
 */
export function ticketLink({ connection, from, to }: Leg): BookingLink | null {
  switch (connection.mode) {
    case 'flight': {
      const search = encodeURIComponent(`Flights from ${from.name} to ${to.name}`);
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

export function hotelLink({ name, state }: Place): BookingLink {
  const search = encodeURIComponent(`hotels in ${name === state ? name : `${name}, ${state}`}`);
  return { site: 'Google Hotels', url: `https://www.google.com/travel/search?q=${search}` };
}
