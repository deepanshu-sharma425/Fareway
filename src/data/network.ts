import type { Network } from '../engine/types';
import { connections } from './connections';
import { places } from './places';

/** The real data that the app ships with. */
export const network: Network = { places, connections };
