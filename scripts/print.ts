import { formatRupees } from '../src/engine/prosCons';
import type { Month, RankedRoute } from '../src/engine/types';

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const hoursText = (hours: number) => `${Math.round(hours * 10) / 10} h`;

export function readMonth(text: string | undefined): Month {
  const month = Number(text);
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('Month must be a number from 1 to 12');
  }
  return month as Month;
}

export function describeLegs(route: RankedRoute): string {
  return route.legs
    .map((leg, index) => {
      const from = index === 0 ? `${leg.from.name} ` : '';
      return `${from}→ ${leg.connection.label} (${hoursText(leg.connection.hours)}) → ${leg.to.name}`;
    })
    .join(' ');
}

export function printRoute(route: RankedRoute, position: number): void {
  const { totals, tags, pros, cons } = route;
  const nights = totals.nights.length > 0 ? `, ${count(totals.nights.length, 'night stay')}` : '';
  const tagText = tags.length > 0 ? `  [${tags.join(', ')}]` : '';

  console.log(`  ${position}. ${describeLegs(route)}${tagText}`);
  console.log(
    `     ${formatRupees(totals.priceMin)} to ${formatRupees(totals.priceMax)} per person ` +
      `(estimate, average ${formatRupees(totals.price)}), ${hoursText(totals.hours)}, ` +
      `${count(totals.changes, 'change')}${nights}, tiredness ${Math.round(totals.tiredness)}`,
  );
  console.log(`     + ${pros.map((note) => note.text).join('; ')}`);
  console.log(
    `     - ${cons.map((note) => (note.detail ? `${note.text} (${note.detail})` : note.text)).join('; ')}`,
  );
}
