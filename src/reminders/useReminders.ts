import { useEffect, useState } from 'react';

import type { Day } from '@/lib/dates';

import { loadReminders } from './phone';

/** The day on which each trip starts, for the trips with a reminder. */
export function useReminders() {
  const [starts, setStarts] = useState<Record<string, Day | undefined>>({});
  useEffect(() => {
    loadReminders()
      .then(setStarts)
      .catch(() => {
        // The buttons still work.
      });
  }, []);
  return {
    starts,
    change: (tripId: string, start: Day | undefined) =>
      setStarts((old) => ({ ...old, [tripId]: start })),
  };
}
