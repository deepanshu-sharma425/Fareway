/** npm run route -- delhi leh 7 [travellers] */
import { getNetwork } from '../src/data/network';
import { findPlace, searchTrip } from '../src/engine/searchTrip';
import type { Filter } from '../src/engine/types';
import { MONTHS, printRoute, readMonth } from './print';

const TITLES: Record<Filter, string> = { price: 'Price', comfort: 'Comfort', mix: 'Mix' };

function main([from, to, monthText, travellersText = '1']: string[]) {
  if (!from || !to || !monthText) {
    throw new Error('Use: npm run route -- <from> <to> <month 1-12> [travellers]');
  }
  const month = readMonth(monthText);
  const travellers = Number(travellersText);
  const network = getNetwork(from);
  const result = searchTrip(network, { from, to, month, travellers });

  const [start, end] = [findPlace(network, from), findPlace(network, to)];
  console.log(
    `${start.name} to ${end.name}, ${MONTHS[month - 1]}, ${travellers} traveller(s), ` +
      `${result.routeCount} routes compared`,
  );
  if (result.trainMessage) console.log(result.trainMessage);

  for (const filter of ['price', 'comfort', 'mix'] as const) {
    console.log(`\n${TITLES[filter]}`);
    if (result.top[filter].length === 0) console.log('  No route this month');
    result.top[filter].forEach((route, index) => printRoute(route, index + 1));
  }

  if (result.notSuggested.length > 0) console.log('\nNot suggested this month');
  for (const { from: a, to: b, labels, status, reason } of result.notSuggested) {
    console.log(`  ${a.name} to ${b.name} (${labels.join(', ')}): ${status}. ${reason}.`);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
