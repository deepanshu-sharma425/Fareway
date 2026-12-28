import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { messageOf } from '@/lib/api';
import type { NewTrip, SavedTrip } from '@/lib/savedTrip';
import { dropReminder, keepReminders } from '@/reminders/phone';
import { useSession } from '@/session/SessionProvider';

interface SavedTripsContext {
  /** null until the list is here. */
  trips: readonly SavedTrip[] | null;
  /** Why the list could not load, or an empty text. */
  problem: string;
  reload: () => void;
  save: (trip: NewTrip) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

/** A reminder too many is no reason to stop. */
const ignore = () => {};

const Context = createContext<SavedTripsContext | null>(null);

export function useSavedTrips(): SavedTripsContext {
  const value = use(Context);
  if (!value) throw new Error('useSavedTrips needs a <SavedTripsProvider> above it');
  return value;
}

export function SavedTripsProvider({ children }: { children: ReactNode }) {
  const { request } = useSession();
  const [trips, setTrips] = useState<readonly SavedTrip[] | null>(null);
  const [problem, setProblem] = useState('');

  const reload = useCallback(() => {
    request<{ trips: SavedTrip[] }>('/api/trips').then(
      (result) => {
        setTrips(result.trips);
        setProblem('');
        keepReminders(result.trips.map(({ id }) => id)).catch(ignore);
      },
      (error: unknown) => setProblem(messageOf(error)),
    );
  }, [request]);

  useEffect(reload, [reload]);

  const value = useMemo<SavedTripsContext>(
    () => ({
      trips,
      problem,
      reload,
      save: async (trip) => {
        const saved = await request<{ trip: SavedTrip }>('/api/trips', { body: trip });
        setTrips((old) => [saved.trip, ...(old ?? []).filter(({ id }) => id !== saved.trip.id)]);
      },
      remove: async (id) => {
        await request(`/api/trips/${id}`, { method: 'DELETE' });
        setTrips((old) => old?.filter((trip) => trip.id !== id) ?? null);
        dropReminder(id).catch(ignore);
      },
    }),
    [trips, problem, reload, request],
  );

  return <Context value={value}>{children}</Context>;
}
