import { randomBytes } from 'node:crypto';

import { cleanName } from '@/lib/group';
import type { Group, NewGroup } from '@/lib/group';
import { planParams } from '@/lib/plan';

import { hashToken } from './db';
import type { Db } from './db';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Long enough to agree on a trip. After that the names are deleted. */
const LIFE_MS = 60 * DAY_MS;
const MAX_VOTERS = 30;

export function createGroups(db: Db, now = Date.now) {
  return {
    /** Returns the id, which nobody can guess. */
    async create(userId: string, { plan, places }: NewGroup): Promise<string> {
      const id = randomBytes(12).toString('base64url');
      await db(
        `WITH old AS (DELETE FROM groups WHERE ends_at <= $5)
         INSERT INTO groups (id, owner_id, plan, places, ends_at) VALUES ($1, $2, $3, $4, $6)`,
        [
          id,
          userId,
          JSON.stringify(planParams(plan)),
          JSON.stringify(places),
          now(),
          now() + LIFE_MS,
        ],
      );
      return id;
    },

    /** null when the link is wrong or too old. */
    async find(id: string, voter: string): Promise<Group | null> {
      const rows = await db<{
        owner: string;
        plan: string;
        places: string;
        name: string | null;
        place: string | null;
        isMine: boolean;
      }>(
        `SELECT users.name AS owner, plan, places, votes.name, votes.place,
           coalesce(voter_hash = $2, false) AS "isMine"
         FROM groups JOIN users ON users.id = owner_id LEFT JOIN votes ON group_id = groups.id
         WHERE groups.id = $1 AND ends_at > $3 ORDER BY voted_at`,
        [id, hashToken(voter), now()],
      );
      const [first] = rows;
      if (!first) return null;
      const votes = rows.flatMap(({ name, place }) => (name && place ? [{ name, place }] : []));
      return {
        by: cleanName(first.owner.split(' ')[0]),
        plan: JSON.parse(first.plan) as Group['plan'],
        places: JSON.parse(first.places) as string[],
        votes,
        mine: rows.find(({ isMine }) => isMine)?.place ?? null,
      };
    },

    /** One vote for each device. A second one replaces the first. false when it can't count. */
    async vote(id: string, voter: string, name: string, place: string): Promise<boolean> {
      const found = await db(
        `INSERT INTO votes (group_id, voter_hash, name, place, voted_at)
         SELECT id, $2, $3, $4, $5 FROM groups
         WHERE id = $1 AND ends_at > $5 AND places::jsonb ? $4
           AND ((SELECT count(*) FROM votes WHERE group_id = $1) < $6
             OR EXISTS (SELECT 1 FROM votes WHERE group_id = $1 AND voter_hash = $2))
         ON CONFLICT (group_id, voter_hash)
         DO UPDATE SET name = excluded.name, place = excluded.place
         RETURNING place`,
        [id, hashToken(voter), name, place, now(), MAX_VOTERS],
      );
      return found.length > 0;
    },
  };
}
