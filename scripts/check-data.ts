import { network } from '../src/data/network';
import { checkData } from '../src/engine/checkData';

const { errors, warnings } = checkData(network, new Date());
const estimates = network.connections.filter((item) => item.status === 'estimate').length;

for (const warning of warnings) console.log(`Warning: ${warning}`);
for (const error of errors) console.error(`Error: ${error}`);
console.log(
  `${network.places.length} places, ${network.connections.length} connections ` +
    `(${network.connections.length - estimates} checked, ${estimates} estimates), ` +
    `${errors.length} errors, ${warnings.length} warnings`,
);
if (errors.length > 0) process.exitCode = 1;
