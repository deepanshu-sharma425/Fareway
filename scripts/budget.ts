/** npm run budget -- delhi 5000 3 10 [mountain,quiet] [budget|mid|expensive] [family] */
import type { BudgetTrip } from '../src/engine/budget';
import { formatRupees } from '../src/engine/prosCons';
import { findMatches } from '../src/lib/matches';
import { readPlan } from '../src/lib/plan';
import { MONTHS, readMonth } from './print';

const describe = ({ place, cost, moneyLeft, daysThere }: BudgetTrip) =>
  `${place.name}: ${formatRupees(cost)} (estimate), ` +
  `${moneyLeft >= 0 ? `${formatRupees(moneyLeft)} left` : `${formatRupees(-moneyLeft)} over`}, ` +
  `${daysThere.toFixed(1)} days there`;

function main([from, budget, days, monthText, likes, hotel, company]: string[]) {
  if (!from || !monthText) {
    throw new Error('Use: npm run budget -- <from> <budget> <days> <month 1-12> [likes] [hotel]');
  }
  if (!(Number(budget) > 0) || !(Number(days) > 0)) {
    throw new Error('Budget and days must be above zero');
  }
  // The same reading as for a web address, so a typo in a like is simply left out.
  const plan = readPlan({ from, budget, days, month: readMonth(monthText), likes, hotel, company });
  if (plan.from !== from) throw new Error(`There is no city with the id ${from}`);

  console.log(
    `From ${from}, ${formatRupees(plan.budget)}, ${plan.days} days, ${MONTHS[plan.month - 1]}, ` +
      `${plan.likes.join(' and ') || 'anything'}, ${plan.hotel} hotels`,
  );
  const { ranked, closest } = findMatches(plan);
  for (const { trip, score } of ranked) console.log(`  ${Math.round(score)}  ${describe(trip)}`);
  if (closest) console.log(`  Nothing fits. The closest is ${describe(closest)}`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
