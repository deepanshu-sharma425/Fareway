import type { SavedTrip } from '../savedTrip';
import { remindersFor, tripOf } from '../reminders';

const TRIP: SavedTrip = {
  id: 'a1b2',
  from: 'delhi',
  to: 'goa',
  month: 3,
  travellers: 2,
  route: 'x',
};
const NOW = new Date(2027, 0, 1, 12);

test('one message to book and one the day before, both at 10 in the morning here', () => {
  const [book, go, ...others] = remindersFor(TRIP, '2027-03-15', NOW);
  expect(others).toEqual([]);
  expect(book).toMatchObject({ day: '2027-02-13', title: 'Time to book your trip to Goa' });
  expect(book.body).toBe('You start on Monday 15 March. Check the prices and book your tickets.');
  expect(book.at).toEqual(new Date(2027, 1, 13, 10));
  expect(go).toMatchObject({ day: '2027-03-14', title: 'Tomorrow you go to Goa' });
  expect(go.body).toBe('From Delhi to Goa. Keep your tickets and your ID ready.');
  expect(go.at).toEqual(new Date(2027, 2, 14, 10));
});

test('leaves out what would come too late', () => {
  const days = (start: string) => remindersFor(TRIP, start, NOW).map(({ day }) => day);
  expect(days('2027-02-01')).toEqual(['2027-01-02', '2027-01-31']);
  // 30 days before is today, and 10 o'clock is over.
  expect(days('2027-01-31')).toEqual(['2027-01-30']);
  expect(days('2027-01-03')).toEqual(['2027-01-02']);
  expect(days('2027-01-02')).toEqual([]);
});

test('knows its own messages', () => {
  const ids = remindersFor(TRIP, '2027-03-15', NOW).map(({ id }) => id);
  expect(new Set(ids).size).toBe(2);
  expect(ids.map(tripOf)).toEqual(['a1b2', 'a1b2']);
  expect(tripOf('something-else')).toBeNull();
});
