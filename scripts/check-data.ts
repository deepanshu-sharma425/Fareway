import { CITIES, getNetwork, network } from '../src/data/network';
import { checkData } from '../src/engine/checkData';
import type { Network } from '../src/engine/types';

// The ways from a start are checked below, each with the estimates that belong to it.
const known: Network = {
  ...network,
  places: network.places.map((place) => ({
    ...place,
    roles: place.roles.filter((role) => role !== 'start'),
  })),
};
const { errors, warnings } = checkData(known, new Date());
const estimates = network.connections.filter((item) => item.status === 'estimate').length;

for (const warning of warnings) console.log(`Warning: ${warning}`);
for (const error of errors) console.error(`Error: ${error}`);
console.log(
  `${network.places.length} places, ${network.connections.length} connections ` +
    `(${network.connections.length - estimates} checked, ${estimates} estimates), ` +
    `${errors.length} errors, ${warnings.length} warnings`,
);

/** The same check with this city as the only start. */
function checkCity(from: string): string[] {
  const { places, ...rest }: Network = getNetwork(from);
  const withStart = places.map((place) => ({
    ...place,
    roles: [
      ...place.roles.filter((role) => role !== 'start'),
      ...(place.id === from ? (['start'] as const) : []),
    ],
  }));
  return checkData({ ...rest, places: withStart }, new Date()).errors;
}

// The large cities, and some of all others. "npm run check:data -- all" takes longer.
const all = process.argv.includes('all');
const cities = CITIES.filter((_, index) => all || index < 40 || index % 50 === 0);
let wrong = 0;
for (const { place } of cities) {
  const found = checkCity(place.id);
  if (found.length > 0) wrong += 1;
  for (const error of found) console.error(`Error: from ${place.name}: ${error}`);
}
console.log(
  `${CITIES.length} cities to start from, ${cities.length} checked, ${wrong} with errors`,
);
if (errors.length > 0 || wrong > 0) process.exitCode = 1;
