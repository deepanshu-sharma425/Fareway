import type { Place } from '../../engine/types';
import { CLIMATE } from '../climate';
import { CROWDS } from '../crowds';
import { abroad } from './abroad';
import { east } from './east';
import { gateways } from './gateways';
import { north } from './north';
import type { Destination } from './shape';
import { south } from './south';
import { west } from './west';

const toPlace = ({
  at: [lat, lon, altitudeM],
  roles = ['destination'],
  station = false,
  airport = false,
  days: [minDays, fullDays],
  rooms: [mid, expensive],
  ...rest
}: Destination): Place => ({
  ...rest,
  lat,
  lon,
  altitudeM,
  roles,
  hasRailway: station,
  hasAirport: airport,
  minDays,
  fullDays,
  rooms: { mid, expensive },
  climate: CLIMATE[rest.id],
  crowds: CROWDS[rest.id],
});

/**
 * Every place that the app suggests, and the cities where people change on the way there. The costs
 * are estimates. The pages behind the costs, the weather and the entry rules are in
 * DATA_TO_CHECK.md.
 */
export const places: readonly Place[] = [
  ...[north, west, south, east, abroad].flat().map(toPlace),
  ...gateways,
];
