import { useEffect, useState } from 'react';

import { useSession } from '@/session/SessionProvider';

import type { Day, LegDays } from './dates';
import { hasServer } from './server';

/** The cheapest flight there and back that someone found in the last days, for one person. */
export interface Fare {
  rupees: number;
  leaves: Day;
  back: Day;
  /** The person asked for other days, and this is the cheapest of the month. */
  isOtherDay: boolean;
  url: string;
}

/** A real price for this flight, when somebody looked for it lately. null while nobody knows. */
export function useFare(from?: string, to?: string, days?: LegDays | null): Fare | null {
  const { request } = useSession();
  const key =
    hasServer && from && to && days
      ? new URLSearchParams({ from, to, leaves: days.leaves, back: days.back }).toString()
      : '';
  const [found, setFound] = useState<{ key: string; fare: Fare | null }>({ key: '', fare: null });

  useEffect(() => {
    if (!key) return;
    let isCurrent = true;
    request<{ fare: Fare | null }>(`/api/fares?${key}`).then(
      ({ fare }) => isCurrent && setFound({ key, fare }),
      () => {
        // The estimate is on the page already, so nothing is missing.
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [key, request]);

  return key !== '' && found.key === key ? found.fare : null;
}
