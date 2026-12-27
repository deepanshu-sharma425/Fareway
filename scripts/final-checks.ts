/**
 * npm run check:final
 * The checks from the project brief, on the real data. It prints the numbers behind each one,
 * so a failed check can be understood. Never change the data only to make a check pass.
 */
import { getNetwork, network } from '../src/data/network';
import { byCloseness, searchBudget } from '../src/engine/budget';
import { cheapestTicket } from '../src/engine/dijkstra';
import { buildGraph, listRoutes } from '../src/engine/listRoutes';
import { formatRupees } from '../src/engine/prosCons';
import { findCandidates, searchTrip } from '../src/engine/searchTrip';
import { getTotals } from '../src/engine/totals';
import type { Month, RankedRoute } from '../src/engine/types';
import { describeLegs, hoursText } from './print';

let failed = 0;

function check(name: string, passed: boolean, numbers: readonly string[]) {
  if (!passed) failed += 1;
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}`);
  numbers.forEach((line) => console.log(`        ${line}`));
}

const search = (from: string, to: string, month: Month, travellers = 1) =>
  searchTrip(getNetwork(from), { from, to, month, travellers });
const summary = (route: RankedRoute) =>
  `${describeLegs(route)}: ${formatRupees(route.totals.price)}, ${hoursText(route.totals.hours)}, ` +
  `tiredness ${Math.round(route.totals.tiredness)}`;

// Delhi to Leh in July
const july = search('delhi', 'leh', 7);
const shown = new Set(Object.values(july.top).flat().map(describeLegs));
const julyComfort = july.top.comfort[0];
check('Delhi to Leh, July: at least 3 routes', shown.size >= 3, [
  `${july.routeCount} routes compared, ${shown.size} different ones shown`,
]);
check(
  'Delhi to Leh, July: the flight wins Comfort and shows the altitude con',
  julyComfort.legs.length === 1 &&
    julyComfort.legs[0].connection.mode === 'flight' &&
    julyComfort.cons.some((con) => con.text.startsWith('Altitude risk')),
  [...july.top.comfort.map(summary), `Cons: ${julyComfort.cons.map((con) => con.text).join('; ')}`],
);
check(
  'Delhi to Leh: the app says that no train reaches Leh',
  july.trainMessage?.startsWith('No train reaches Leh') ?? false,
  [july.trainMessage ?? 'no message'],
);

// Delhi to Leh in December
const december = findCandidates(getNetwork('delhi'), {
  from: 'delhi',
  to: 'leh',
  month: 12,
  travellers: 1,
});
const lastLegs = new Set(
  december.map(({ legs }) => {
    const { from, connection } = legs[legs.length - 1];
    return `${from.name} to Leh by ${connection.mode}`;
  }),
);
check(
  'Delhi to Leh, December: every way into Leh is a flight',
  december.length > 0 && december.every(({ legs }) => legs.at(-1)?.connection.mode === 'flight'),
  [`${december.length} routes`, ...lastLegs],
);
const closed = search('delhi', 'leh', 12).notSuggested;
check(
  'Delhi to Leh, December: both roads are under "Not suggested this month" with a reason',
  ['manali', 'srinagar'].every((id) =>
    closed.some((item) => item.from.id === id && item.to.id === 'leh' && item.reason),
  ),
  closed.map(
    (item) =>
      `${item.from.name} to ${item.to.name} (${item.labels.join(', ')}), ${item.status}: ${item.reason}`,
  ),
);

// Jaipur to Shimla
const MONTHS: Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const toShimla = MONTHS.flatMap((month) =>
  findCandidates(getNetwork('jaipur'), { from: 'jaipur', to: 'shimla', month, travellers: 1 }),
);
const viaJaisalmer = toShimla.filter(({ legs }) => legs.some((leg) => leg.to.id === 'jaisalmer'));
check('Jaipur to Shimla never goes through Jaisalmer', viaJaisalmer.length === 0, [
  `${toShimla.length} routes over 12 months, ${viaJaisalmer.length} through Jaisalmer`,
]);

// Delhi to Varanasi
const toVaranasi = search('delhi', 'varanasi', 11);
const direct = Object.values(toVaranasi.top)
  .flat()
  .filter((route) => route.legs.length === 1 && route.legs[0].connection.mode === 'train');
check('Delhi to Varanasi shows a direct train', direct.length > 0, direct.map(summary));

// Budget search
const fiveThousand = searchBudget(getNetwork('delhi'), {
  from: 'delhi',
  budget: 5000,
  days: 3,
  month: 10,
});
check(
  'Delhi, ₹5,000, 3 days, October: all results fit, and Leh is not there',
  fiveThousand.trips.length > 0 &&
    fiveThousand.trips.every((trip) => trip.cost <= 5000 && trip.place.id !== 'leh'),
  fiveThousand.trips.map((trip) => `${trip.place.name}: ${formatRupees(trip.cost)}`),
);
const fiveHundred = searchBudget(getNetwork('delhi'), {
  from: 'delhi',
  budget: 500,
  days: 3,
  month: 10,
});
const [closest] = [...fiveHundred.others].sort(byCloseness);
check(
  'Delhi, ₹500, 3 days, October: shows the closest place and its cost',
  fiveHundred.trips.length === 0 && closest !== undefined,
  closest ? [`${closest.place.name}: ${formatRupees(closest.cost)}`] : ['nothing'],
);

// Car price
const cars = network.connections.filter((item) => item.mode === 'car');
const carPrice = (travellers: number, index: number) => {
  const [route] = listRoutes(
    buildGraph(network.places, [cars[index]]),
    cars[index].from,
    cars[index].to,
  );
  return getTotals(route, travellers).ticketPrice;
};
check(
  'By car, the price per person is lower for 4 travellers than for 1',
  cars.every((_, index) => carPrice(4, index) < carPrice(1, index)),
  [
    `${cars[0].from} to ${cars[0].to}: ${formatRupees(carPrice(1, 0))} for 1, ` +
      `${formatRupees(carPrice(4, 0))} each for 4 (${cars.length} car trips compared)`,
  ],
);

// The two algorithms agree on the real data too. A list of every route needs a limit on the legs,
// so where Dijkstra finds a cheaper ticket with more legs, the list must not have a cheaper one.
const LIST_LEGS = 4;
const starts = network.places.filter((place) => place.roles.includes('start'));
const ends = network.places.filter((place) => place.roles.includes('destination'));
let equal = 0;
let longer = 0;
const different: string[] = [];
for (const start of starts) {
  const { places, connections } = getNetwork(start.id);
  const graph = buildGraph(places, connections);
  for (const end of ends.filter(({ id }) => id !== start.id)) {
    const routes = listRoutes(graph, start.id, end.id, { maxLegs: LIST_LEGS });
    const listed = routes.reduce(
      (best, legs) => Math.min(best, getTotals(legs, 1).ticketPrice),
      Infinity,
    );
    const found = cheapestTicket(graph, start.id, end.id, 1);
    const isLonger = found !== null && found.route.length > LIST_LEGS;
    if (isLonger && found.price <= listed + 0.01) longer += 1;
    else if (found !== null && Math.abs(listed - found.price) <= 0.01) equal += 1;
    else different.push(`${start.name} to ${end.name}: list ${listed}, Dijkstra ${found?.price}`);
  }
}
check('Dijkstra and the full list find the same cheapest ticket', different.length === 0, [
  `${equal} trips with the same price, ${longer} where more than ${LIST_LEGS} legs are cheaper still`,
  ...different,
]);

console.log(failed === 0 ? '\nAll checks passed' : `\n${failed} checks failed`);
if (failed > 0) process.exitCode = 1;
