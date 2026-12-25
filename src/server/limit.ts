import { hashToken } from './db';
import type { Db } from './db';

export interface Limiter {
  /** Counts one try. false when this id has no tries left. */
  take: (id: string) => Promise<boolean>;
  clear: (id: string) => Promise<void>;
}

/**
 * Allows `max` tries per id, and starts again `windowMs` after the first one. The count is in the
 * database, because online the app runs on many small servers that do not share their memory.
 */
export function createLimiter(
  db: Db,
  name: string,
  max: number,
  windowMs: number,
  now = Date.now,
): Limiter {
  // Ids are emails and network addresses, so only a hash is stored.
  const toKey = (id: string) => hashToken(`${name}:${id}`);

  return {
    take: async (id) => {
      // One statement, so many requests at once can't slip past the limit.
      const [row] = await db<{ count: number }>(
        `WITH old AS (DELETE FROM tries WHERE ends_at <= $2 AND id <> $1)
         INSERT INTO tries (id, count, ends_at) VALUES ($1, 1, $3)
         ON CONFLICT (id) DO UPDATE SET
           count = CASE WHEN tries.ends_at <= $2 THEN 1 ELSE tries.count + 1 END,
           ends_at = CASE WHEN tries.ends_at <= $2 THEN excluded.ends_at ELSE tries.ends_at END
         RETURNING count`,
        [toKey(id), now(), now() + windowMs],
      );
      return row.count <= max;
    },
    clear: async (id) => {
      await db('DELETE FROM tries WHERE id = $1', [toKey(id)]);
    },
  };
}
