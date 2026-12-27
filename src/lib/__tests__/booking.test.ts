import { places } from '@/data/places';
import type { Connection, Mode, Place } from '@/engine/types';

import { hotelLink, ticketLink } from '../booking';

const placeOf = (id: string) => places.find((place) => place.id === id) as Place;
const legBy = (mode: Mode) => ({
  connection: { mode } as Connection,
  from: placeOf('delhi'),
  to: placeOf('port-blair'),
});

test('a flight opens a search for both cities', () => {
  const link = ticketLink(legBy('flight'));
  expect(link?.site).toBe('Google Flights');
  expect(new URL(link!.url).searchParams.get('q')).toBe('Flights from Delhi to Port Blair');
});

test('trains and buses open the site that sells them', () => {
  expect(new URL(ticketLink(legBy('train'))!.url).host).toBe('www.irctc.co.in');
  expect(new URL(ticketLink(legBy('bus'))!.url).host).toBe('www.redbus.in');
});

test('there is no ticket for a taxi or your own car', () => {
  expect(ticketLink(legBy('taxi'))).toBeNull();
  expect(ticketLink(legBy('car'))).toBeNull();
});

test('hotels are searched with the state, and a place that is its own state only once', () => {
  const search = (id: string) => new URL(hotelLink(placeOf(id)).url).searchParams.get('q');
  expect(search('leh')).toBe('hotels in Leh, Ladakh');
  expect(search('goa')).toBe('hotels in Goa');
});

test('with dates, flights and hotels open for these days', () => {
  const days = { leaves: '2027-01-15', back: '2027-01-20' };
  const flight = new URL(ticketLink(legBy('flight'), days)!.url);
  expect(flight.searchParams.get('q')).toBe(
    'Flights from Delhi to Port Blair on 2027-01-15 through 2027-01-20',
  );
  const stay = { checkIn: '2027-01-15', checkOut: '2027-01-20', travellers: 3 };
  const hotel = new URL(hotelLink(placeOf('leh'), stay).url);
  expect(hotel.host).toBe('www.booking.com');
  expect(Object.fromEntries(hotel.searchParams)).toEqual({
    ss: 'Leh, Ladakh',
    checkin: '2027-01-15',
    checkout: '2027-01-20',
    group_adults: '3',
    no_rooms: '2',
  });
});
