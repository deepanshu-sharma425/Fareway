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
