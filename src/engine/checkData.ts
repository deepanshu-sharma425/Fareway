import { CONFIG } from './config';
import { distanceKm } from './geo';
import { buildGraph, listRoutes } from './listRoutes';
import type { Connection, Network } from './types';

export interface DataReport {
  errors: string[];
  warnings: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function checkConnection(connection: Connection, today: Date): DataReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { id, openMonths, riskyMonths } = connection;

  if (connection.from === connection.to) errors.push(`${id}: starts and ends at the same place`);
  if (connection.priceMin > connection.priceMax) {
    errors.push(`${id}: minimum price is above the maximum`);
  }
  if (connection.priceMin < 0) errors.push(`${id}: price is below zero`);
  if (connection.hours <= 0) errors.push(`${id}: hours must be above zero`);
  if (openMonths.length === 0) errors.push(`${id}: open months are missing`);
  if ((openMonths.length < 12 || riskyMonths.length > 0) && !connection.closedReason) {
    errors.push(`${id}: closed or risky months need a reason`);
  }
  if (riskyMonths.some((month) => !openMonths.includes(month))) {
    errors.push(`${id}: a risky month must also be an open month`);
  }
  if (connection.priceFor === 'vehicle' && !connection.seats) {
    errors.push(`${id}: a vehicle price needs the number of seats`);
  }
  if (!connection.source.trim()) errors.push(`${id}: source is missing`);
  if (connection.status === 'checked' && !connection.source.startsWith('https://')) {
    errors.push(`${id}: "checked" needs a link as its source`);
  }

  const checkedAt = Date.parse(connection.lastChecked);
  const ageDays = (today.getTime() - checkedAt) / DAY_MS;
  if (Number.isNaN(checkedAt)) errors.push(`${id}: lastChecked is not a date`);
  else if (ageDays > CONFIG.data.warnAfterDays) {
    warnings.push(`${id}: not checked for ${Math.floor(ageDays)} days`);
  }
  return { errors, warnings };
}

function findDuplicates(items: readonly string[]): string[] {
  return [...new Set(items.filter((item, index) => items.indexOf(item) !== index))];
}

export function checkData(network: Network, today: Date): DataReport {
  const { places, connections, maxLegs } = network;
  const placeById = new Map(places.map((place) => [place.id, place]));
  const reports = connections.map((connection) => checkConnection(connection, today));
  const errors = reports.flatMap((report) => report.errors);
  const warnings = reports.flatMap((report) => report.warnings);

  for (const id of findDuplicates(places.map((place) => place.id))) {
    errors.push(`${id}: duplicate place id`);
  }
  for (const id of findDuplicates(connections.map((connection) => connection.id))) {
    errors.push(`${id}: duplicate connection id`);
  }
  const sameTrip = ({ from, to, mode, label }: Connection) =>
    `${[from, to].sort().join('-')} ${mode} "${label}"`;
  for (const trip of findDuplicates(connections.map(sameTrip))) {
    errors.push(`${trip}: listed twice`);
  }

  for (const place of places) {
    if (place.bestMonths.length === 0) errors.push(`${place.id}: best months are missing`);
  }

  for (const { id, from, to, mode, hours } of connections) {
    const [start, end] = [placeById.get(from), placeById.get(to)];
    if (!start) errors.push(`${id}: unknown place "${from}"`);
    if (!end) errors.push(`${id}: unknown place "${to}"`);
    if (!start || !end || hours <= 0) continue;

    const speed = distanceKm(start, end) / hours;
    if (speed > CONFIG.data.maxSpeedKmh[mode]) {
      errors.push(`${id}: ${Math.round(speed)} km/h is impossible for a ${mode}`);
    }
  }

  const graph = buildGraph(places, connections);
  for (const start of places.filter((place) => place.roles.includes('start'))) {
    for (const end of places.filter((place) => place.roles.includes('destination'))) {
      if (start.id !== end.id && listRoutes(graph, start.id, end.id, { maxLegs }).length === 0) {
        errors.push(`${end.id}: can never be reached from ${start.id}`);
      }
    }
  }
  return { errors, warnings };
}
