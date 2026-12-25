import type { BudgetQuery } from '@/engine/budget';
import type { Area, Month, PlaceTag } from '@/engine/types';

import { countText, readNumber, readTrip } from './trip';
import type { Params } from './trip';

/** What the questions ask for. null means that anything is fine. */
export interface Plan {
  days: number;
  tag: PlaceTag | null;
  area: Area | null;
  /** Rupees per person for the whole trip. */
  budget: number;
  from: string;
  month: Month;
  travellers: number;
}

/** A place that the AI picked. why is empty when its reason was not good enough to show. */
export interface Suggestion {
  place: string;
  why: string;
}

export const MAX_SUGGESTIONS = 3;
export const WISH_MAX_LENGTH = 200;
export const BUDGET_RANGE = { min: 500, max: 500_000 };

export const KINDS = [
  { value: 'mountain', name: 'Mountains', inSentence: 'to the mountains' },
  { value: 'beach', name: 'Beach', inSentence: 'to the beach' },
  { value: 'heritage', name: 'Cities and forts', inSentence: 'to cities and forts' },
  { value: 'spiritual', name: 'Spiritual places', inSentence: 'to spiritual places' },
  { value: 'weekend', name: 'Somewhere close', inSentence: 'somewhere close' },
  { value: null, name: 'Anything', inSentence: 'anywhere' },
] as const;

export const AREAS = [
  { value: 'india', name: 'In India', inSentence: 'in India' },
  { value: 'abroad', name: 'Another country', inSentence: 'abroad' },
  { value: null, name: 'Both are fine', inSentence: 'in India or abroad' },
] as const;

export const DAYS = [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 21, 30];

/** Rupees per person. Another country starts higher, because of the flight. */
export const BUDGETS: Record<Area | 'both', readonly number[]> = {
  india: [5000, 8000, 10_000, 15_000, 20_000, 30_000, 50_000, 75_000],
  abroad: [25_000, 30_000, 40_000, 50_000, 75_000, 100_000, 150_000, 200_000],
  both: [5000, 10_000, 15_000, 20_000, 30_000, 50_000, 75_000, 100_000],
};

const inSentence = <T>(options: readonly { value: T; inSentence: string }[], value: T) =>
  options.find((option) => option.value === value)?.inSentence ?? '';

/** "5 days to the beach, in India" */
export const planText = ({ days, tag, area }: Pick<Plan, 'days' | 'tag' | 'area'>) =>
  `${countText(days, 'day')} ${inSentence(KINDS, tag)}, ${inSentence(AREAS, area)}`;

/** What a trip that does not fit is missing: "more money and more days" */
export const needsText = (trip: { overBudget: boolean; tooShort: boolean }) =>
  [trip.overBudget && 'more money', trip.tooShort && 'more days'].filter(Boolean).join(' and ');

/** A value that is not in the list, like ₹7,500 from the AI, gets its own place in it. */
export const withValue = (values: readonly number[], value: number) =>
  [...new Set([...values, value])].sort((a, b) => a - b);

const orNull = <T extends string>(value: unknown, choices: readonly (T | null)[]) =>
  choices.find((choice) => choice !== null && choice === value) ?? null;

/** Reads a plan from a web address or a request, and replaces every value that makes no sense. */
export function readPlan(params: Params): Plan {
  const { from, month, travellers } = readTrip(params);
  return {
    from,
    month,
    travellers,
    days: readNumber(params.days, 1, 30, 5),
    budget: readNumber(params.budget, BUDGET_RANGE.min, BUDGET_RANGE.max, 10_000),
    tag: orNull(
      params.tag,
      KINDS.map(({ value }) => value),
    ),
    area: orNull(
      params.area,
      AREAS.map(({ value }) => value),
    ),
  };
}

/** The same plan for a link. An address has no null, so those are left out. */
export const planParams = ({ tag, area, ...plan }: Plan) => ({
  ...plan,
  ...(tag && { tag }),
  ...(area && { area }),
});

export const toSearch = ({ tag, area, ...plan }: Plan): BudgetQuery => ({
  ...plan,
  tag: tag ?? undefined,
  area: area ?? undefined,
});
