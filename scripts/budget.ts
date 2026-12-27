/** npm run budget -- delhi 5000 3 10 [mountain] */
import { getNetwork } from '../src/data/network';
import { searchBudget } from '../src/engine/budget';
import type { BudgetTrip } from '../src/engine/budget';
import { formatRupees } from '../src/engine/prosCons';
import type { PlaceTag } from '../src/engine/types';
import { MONTHS, readMonth } from './print';

const TAGS: readonly string[] = ['mountain', 'beach', 'heritage', 'spiritual', 'weekend'];
const isTag = (text: string): text is PlaceTag => TAGS.includes(text);

const describe = ({ place, cost, moneyLeft, daysThere }: BudgetTrip) =>
  `${place.name}: ${formatRupees(cost)} (estimate), ` +
  `${moneyLeft >= 0 ? `${formatRupees(moneyLeft)} left` : `${formatRupees(-moneyLeft)} over`}, ` +
  `${daysThere.toFixed(1)} days there`;

function main([from, budgetText, daysText, monthText, tag]: string[]) {
  if (!from || !monthText) {
    throw new Error('Use: npm run budget -- <from> <budget> <days> <month 1-12> [tag]');
  }
  if (tag && !isTag(tag)) throw new Error(`Tag must be one of: ${TAGS.join(', ')}`);
  const [budget, days, month] = [Number(budgetText), Number(daysText), readMonth(monthText)];
  if (!(budget > 0) || !(days > 0)) throw new Error('Budget and days must be above zero');

  console.log(`From ${from}, ${formatRupees(budget)}, ${days} days, ${MONTHS[month - 1]}`);
  const { trips, closest } = searchBudget(getNetwork(from), {
    from,
    budget,
    days,
    month,
    tag: tag && isTag(tag) ? tag : undefined,
  });
  for (const trip of trips) console.log(`  ${describe(trip)}`);
  if (closest) console.log(`  Nothing fits. The closest is ${describe(closest)}`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
