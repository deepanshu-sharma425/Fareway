import { randomUUID } from 'node:crypto';

import type { Month, Network } from '@/engine/types';
import type { NewTrip, SavedTrip } from '@/lib/savedTrip';

import type { Db } from './db';

const MAX_TRIPS = 100;
const COLUMNS = 'id, from_id AS "from", to_id AS "to", month, travellers, route';

const isWhole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max;

/** null unless it names real places and connections. */
export function readTripBody(
  network: Network,
  body: Record<string, unknown> | null,
): NewTrip | null {
  const { from, to, month, travellers, route } = body ?? {};
  const start = network.places.find(({ id }) => id === from);
  const end = network.places.find(({ id }) => id === to);
  if (!start || !end || start === end) return null;
  if (!isWhole(month, 1, 12) || !isWhole(travellers, 1, 6) || typeof route !== 'string')
    return null;
  const ids = route.split('~');
  const isKnown = (id: string) => network.connections.some((connection) => connection.id === id);
  if (ids.length > 6 || !ids.every(isKnown)) return null;
  return { from: start.id, to: end.id, month: month as Month, travellers, route };
}

export function createTrips(db: Db, now = Date.now) {
  return {
    /** Newest first. */
    list: (userId: string) =>
      db
        .prepare(
          `SELECT ${COLUMNS} FROM trips WHERE user_id = ? ORDER BY created_at DESC, rowid DESC`,
        )
        .all(userId)
        .map((row) => ({ ...row })) as unknown as SavedTrip[],

    /** Saving the same trip twice returns the first one. null when the list is full. */
    save(userId: string, trip: NewTrip): SavedTrip | null {
      const values = [userId, trip.from, trip.to, trip.month, trip.travellers, trip.route];
      const known = db
        .prepare(
          `SELECT id FROM trips WHERE user_id = ? AND from_id = ? AND to_id = ? AND month = ?
           AND travellers = ? AND route = ?`,
        )
        .get(...values) as { id: string } | undefined;
      if (known) return { ...trip, id: known.id };

      const { count } = db
        .prepare('SELECT count(*) AS count FROM trips WHERE user_id = ?')
        .get(userId) as { count: number };
      if (count >= MAX_TRIPS) return null;

      const id = randomUUID();
      db.prepare(
        `INSERT INTO trips (id, user_id, from_id, to_id, month, travellers, route, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, ...values, now());
      return { ...trip, id };
    },

    remove(userId: string, id: string): void {
      db.prepare('DELETE FROM trips WHERE id = ? AND user_id = ?').run(id, userId);
    },
  };
}
