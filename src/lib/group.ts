import { findPlace } from '@/engine/searchTrip';
import { getNetwork } from '@/data/network';
import type { Place } from '@/engine/types';

import { planParams, readPlan } from './plan';
import type { Plan } from './plan';

/** Friends who choose between a few trips. Everyone with the link can vote, without an account. */
export interface Group {
  /** The first name of the person who asks. */
  by: string;
  plan: ReturnType<typeof planParams>;
  places: readonly string[];
  votes: readonly { name: string; place: string }[];
  /** What this device voted for. */
  mine: string | null;
}

export const MAX_GROUP_PLACES = 4;
export const VOTER_NAME_MAX = 30;

/** One line without spaces at the ends. Empty when there is nothing left. */
export const cleanName = (value: unknown) =>
  typeof value === 'string'
    ? value
        .replace(/[\p{C}\s]+/gu, ' ')
        .trim()
        .slice(0, VOTER_NAME_MAX)
        .trim()
    : '';

export interface NewGroup {
  plan: Plan;
  places: readonly string[];
}

/** null unless there are at least two real places to choose from. */
export function readGroupBody(body: Record<string, unknown> | null): NewGroup | null {
  if (!body || !Array.isArray(body.places)) return null;
  // What the person typed is private, so it is not shown to the others.
  const plan = { ...readPlan(body), wish: '' };
  const goals = getNetwork(plan.from).places.filter(
    ({ id, roles }) => roles.includes('destination') && id !== plan.from,
  );
  const places = [...new Set(body.places)].filter(
    (id): id is string => typeof id === 'string' && goals.some((place) => place.id === id),
  );
  if (places.length < 2 || places.length > MAX_GROUP_PLACES) return null;
  return { plan, places };
}

export interface Standing {
  place: Place;
  names: readonly string[];
}

/** Each place with the people who want it, in the order of the first list. */
export const standings = ({ plan, places, votes }: Group): Standing[] =>
  places.map((id) => ({
    place: findPlace(getNetwork(readPlan(plan).from), id),
    names: votes.filter(({ place }) => place === id).map(({ name }) => name),
  }));

/** The place with the most votes. null when nobody voted, or two places have the same. */
export function leaderOf(list: readonly Standing[]): Standing | null {
  const [first, second] = [...list].sort((a, b) => b.names.length - a.names.length);
  return first && first.names.length > (second?.names.length ?? 0) ? first : null;
}
