export interface Limiter {
  /** false when this id has used up its tries. */
  isAllowed: (id: string) => boolean;
  count: (id: string) => void;
  clear: (id: string) => void;
}

/** Allows `max` tries per id in a moving window. Kept in memory, so a restart clears it. */
export function createLimiter(max: number, windowMs: number, now = Date.now): Limiter {
  const tries = new Map<string, number[]>();
  const recent = (id: string) => (tries.get(id) ?? []).filter((time) => time > now() - windowMs);

  return {
    isAllowed: (id) => recent(id).length < max,
    count: (id) => {
      // Forget old ids now and then, so the map can't grow forever.
      if (tries.size > 5000) {
        for (const known of [...tries.keys()]) if (recent(known).length === 0) tries.delete(known);
      }
      tries.set(id, [...recent(id), now()]);
    },
    clear: (id) => {
      tries.delete(id);
    },
  };
}
