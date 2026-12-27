import { randomUUID } from 'node:crypto';

import type { Month } from '@/engine/types';
import type { NewTrip, SavedTrip } from '@/lib/savedTrip';
import { legsOf } from '@/lib/trip';

import type { Db } from './db';

const MAX_TRIPS = 100;
const COLUMNS = 'id, from_id AS "from", to_id AS "to", month, travellers, route';

const isWhole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max;

/** null unless it is a real route from one place to the other. */
export function readTripBody(body: Record<string, unknown> | null): NewTrip | null {
  const { from, to, month, travellers, route } = body ?? {};
  if (typeof from !== 'string' || typeof to !== 'string' || typeof route !== 'string') return null;
  if (!isWhole(month, 1, 12) || !isWhole(travellers, 1, 6) || route.length > 1000) return null;
  const legs = legsOf(route, from);
  if (legs?.at(-1)?.to.id !== to || from === to) return null;
  return { from, to, month: month as Month, travellers, route };
}

export function createTrips(db: Db, now = Date.now) {
  return {
    /** Newest first. */
    list: (userId: string) =>
      db<SavedTrip>(`SELECT ${COLUMNS} FROM trips WHERE user_id = $1 ORDER BY position DESC`, [
        userId,
      ]),

    /** Saving the same trip twice returns the first one. null when the list is full. */
    async save(userId: string, trip: NewTrip): Promise<SavedTrip | null> {
      const values = [userId, trip.from, trip.to, trip.month, trip.travellers, trip.route];
      const [known] = await db<{ id: string | null; count: number }>(
        `SELECT count(*)::int AS count, max(id) FILTER (
           WHERE from_id = $2 AND to_id = $3 AND month = $4 AND travellers = $5 AND route = $6
         ) AS id FROM trips WHERE user_id = $1`,
        values,
      );
      if (known.id) return { ...trip, id: known.id };
      if (known.count >= MAX_TRIPS) return null;

      // Two quick taps can both get here. The second one gets the id of the first.
      const [saved] = await db<{ id: string }>(
        `INSERT INTO trips (user_id, from_id, to_id, month, travellers, route, id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (user_id, from_id, to_id, month, travellers, route)
         DO UPDATE SET route = excluded.route RETURNING id`,
        [...values, randomUUID(), now()],
      );
      return { ...trip, id: saved.id };
    },

    async remove(userId: string, id: string): Promise<void> {
      await db('DELETE FROM trips WHERE id = $1 AND user_id = $2', [id, userId]);
    },
  };
}
