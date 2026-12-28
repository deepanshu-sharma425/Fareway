import { hotelPerNight } from '@/engine/budget';
import type { BudgetQuery } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import type { Area, Company, HotelKind, Interest, Month } from '@/engine/types';
import { t } from '@/i18n';

import {
  countText,
  DESTINATIONS,
  listText,
  rangeText,
  readChoice,
  readNumber,
  readTrip,
} from './trip';
import type { Params } from './trip';

/** What the questions ask for. null means that anything is fine. */
export interface Plan {
  days: number;
  /** Nothing in the list means that anything is fine. */
  likes: readonly Interest[];
  company: Company | null;
  area: Area | null;
  hotel: HotelKind;
  /** Rupees per person for the whole trip. */
  budget: number;
  from: string;
  month: Month;
  travellers: number;
  /** The person's own words. */
  wish: string;
}

/** A place that the AI picked. why is empty when its reason was not good enough to show. */
export interface Suggestion {
  place: string;
  why: string;
}

export const MAX_SUGGESTIONS = 3;
export const WISH_MAX_LENGTH = 200;
export const MAX_DAYS = 30;
export const BUDGET_RANGE = { min: 500, max: 500_000 };

export const LIKES: readonly { value: Interest; name: string; inSentence: string }[] = [
  { value: 'mountain', name: 'Mountains', inSentence: 'mountains' },
  { value: 'beach', name: 'Beaches', inSentence: 'beaches' },
  { value: 'snow', name: 'Snow', inSentence: 'snow' },
  { value: 'nature', name: 'Nature and wildlife', inSentence: 'nature' },
  { value: 'heritage', name: 'Forts and history', inSentence: 'history' },
  { value: 'spiritual', name: 'Spiritual places', inSentence: 'spiritual places' },
  { value: 'adventure', name: 'Adventure', inSentence: 'adventure' },
  { value: 'food', name: 'Good food', inSentence: 'good food' },
  { value: 'lively', name: 'City life', inSentence: 'city life' },
  { value: 'quiet', name: 'Peace and quiet', inSentence: 'quiet places' },
  { value: 'close', name: 'Somewhere close', inSentence: 'places close to home' },
];
const INTERESTS = LIKES.map(({ value }) => value);

export const COMPANIES: readonly { value: Company; name: string; people: number }[] = [
  { value: 'alone', name: 'Just me', people: 1 },
  { value: 'couple', name: 'Two of us', people: 2 },
  { value: 'friends', name: 'Friends', people: 4 },
  { value: 'family', name: 'Family with children', people: 4 },
  { value: 'parents', name: 'Family with older parents', people: 4 },
];

export const AREAS = [
  { value: 'india', name: 'In India', inSentence: 'in India' },
  { value: 'abroad', name: 'Another country', inSentence: 'abroad' },
  { value: null, name: 'Both are fine', inSentence: 'in India or abroad' },
] as const;

export const HOTELS: readonly { value: HotelKind; name: string; inSentence: string }[] = [
  { value: 'budget', name: 'Budget', inSentence: 'budget hotels' },
  { value: 'mid', name: 'Mid-range', inSentence: 'mid-range hotels' },
  { value: 'expensive', name: 'Expensive', inSentence: 'expensive hotels' },
];

export const DAYS = [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 21, 30];

/** Rupees per person. Another country starts higher, because of the flight. */
export const BUDGETS: Record<Area | 'both', readonly number[]> = {
  india: [5000, 8000, 10_000, 15_000, 20_000, 30_000, 50_000, 75_000],
  abroad: [25_000, 30_000, 40_000, 50_000, 75_000, 100_000, 150_000, 200_000],
  both: [5000, 10_000, 15_000, 20_000, 30_000, 50_000, 75_000, 100_000],
};

const nameInSentence = <T>(options: readonly { value: T; inSentence: string }[], value: T) =>
  t(options.find((option) => option.value === value)?.inSentence ?? '');

export const likesText = (likes: readonly Interest[]) =>
  listText(likes.map((like) => nameInSentence(LIKES, like)));
export const hotelText = (hotel: HotelKind) => nameInSentence(HOTELS, hotel);

/** "₹700 to ₹1,200" for one person and one night, in most places */
export function nightText(plan: Pick<Plan, 'area' | 'travellers'>, hotel: HotelKind): string {
  const prices = DESTINATIONS.filter(
    ({ entry }) => plan.area === null || (plan.area === 'abroad') === Boolean(entry),
  )
    .map((place) => hotelPerNight(place, hotel, plan.travellers))
    .sort((a, b) => a - b);
  const at = (part: number) => Math.round(prices[Math.floor(prices.length * part)] / 50) * 50;
  return rangeText(formatRupees(at(0.25)), formatRupees(at(0.75)));
}

/** "5 days in India, for beaches and good food" */
export const planText = ({ days, likes, area }: Pick<Plan, 'days' | 'likes' | 'area'>) =>
  [
    `${countText(days, 'day')} ${nameInSentence(AREAS, area)}`,
    likes.length > 0 && t('for {likes}', { likes: likesText(likes) }),
  ]
    .filter(Boolean)
    .join(', ');

/** What a trip that does not fit is missing: "more money and more days" */
export const needsText = (trip: { overBudget: boolean; tooShort: boolean }) =>
  listText([
    ...(trip.overBudget ? [t('more money')] : []),
    ...(trip.tooShort ? [t('more days')] : []),
  ]);

/** A value that is not in the list, like ₹7,500 from the AI, gets its own place in it. */
export const withValue = (values: readonly number[], value: number) =>
  [...new Set([...values, value])].sort((a, b) => a - b);

const orNull = <T extends string>(value: unknown, choices: readonly (T | null)[]) =>
  choices.find((choice) => choice !== null && choice === value) ?? null;

/** "mountain,snow". Older links have one tag, and its word for somewhere close was weekend. */
function readLikes({ likes, tag }: Params): Interest[] {
  const words = typeof likes === 'string' ? likes.split(',') : [tag === 'weekend' ? 'close' : tag];
  return INTERESTS.filter((interest) => words.includes(interest));
}

/** Reads a plan from a web address or a request, and replaces every value that makes no sense. */
export function readPlan(params: Params): Plan {
  const { from, month, travellers } = readTrip(params);
  return {
    from,
    month,
    travellers,
    days: readNumber(params.days, 1, MAX_DAYS, 5),
    budget: readNumber(params.budget, BUDGET_RANGE.min, BUDGET_RANGE.max, 10_000),
    likes: readLikes(params),
    company: orNull(
      params.company,
      COMPANIES.map(({ value }) => value),
    ),
    hotel: readChoice(
      params.hotel,
      HOTELS.map(({ value }) => value),
      'budget',
    ),
    area: orNull(
      params.area,
      AREAS.map(({ value }) => value),
    ),
    wish: typeof params.wish === 'string' ? params.wish.trim().slice(0, WISH_MAX_LENGTH) : '',
  };
}

/** The same plan for a link. What the person did not say is left out. */
export const planParams = ({ likes, company, area, wish, ...plan }: Plan) => ({
  ...plan,
  ...(likes.length > 0 && { likes: likes.join(',') }),
  ...(company && { company }),
  ...(area && { area }),
  ...(wish && { wish }),
});

export const toSearch = ({
  from,
  budget,
  days,
  month,
  travellers,
  hotel,
  area,
}: Plan): BudgetQuery => ({
  from,
  budget,
  days,
  month,
  travellers,
  hotel,
  area: area ?? undefined,
});
