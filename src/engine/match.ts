import type { BudgetTrip } from './budget';
import { isInSeason } from './budget';
import { CONFIG } from './config';
import { distanceKm } from './geo';
import type { Company, Interest, Month, Place } from './types';
import { between, hasSnow, pleasant, weatherIn } from './weather';

/** What the person told us about the trip that they want. */
export interface Wishes {
  /** Nothing in the list means that anything is fine. */
  interests: readonly Interest[];
  company?: Company | null;
  /** What they do not want. */
  dislikes?: readonly Interest[];
  /** Words from their own text that say something about a place, such as "tiger". */
  words?: readonly string[];
  /** Ids of places that they know already. */
  without?: readonly string[];
  /** Ids of the places that they named, or that are in the part of the country that they named. */
  wanted?: readonly string[];
  /** They can't or don't want to walk much. */
  isEasy?: boolean;
  temperature?: 'warm' | 'cool' | null;
}

export type PartKind = 'wishes' | 'weather' | 'time' | 'company' | 'money' | 'words';

/** One reason for or against a trip, from 0 to 1. */
export interface Part {
  kind: PartKind;
  score: number;
  weight: number;
}

export interface Match {
  trip: BudgetTrip;
  /** 0 to 100. */
  score: number;
  parts: readonly Part[];
}

const ALL_INTERESTS: readonly Interest[] = [
  'mountain',
  'snow',
  'beach',
  'nature',
  'adventure',
  'heritage',
  'spiritual',
  'food',
  'lively',
  'quiet',
];

/** 0 to 3: how much of this a person finds at the end of this trip, in this month. */
export function levelOf({ place, there }: BudgetTrip, interest: Interest, month: Month): number {
  if (interest === 'close') {
    const km = distanceKm(there.legs[0].from, place);
    return CONFIG.match.closeKm.filter((limit) => km <= limit).length;
  }
  if (interest === 'snow' && !hasSnow(place, month)) return 0;
  const level = place.offers[interest]?.[0] ?? 0;
  // Nobody finds quiet in a town where every hotel is full.
  if (interest === 'quiet' && place.crowds?.[month - 1] === 4) return Math.max(0, level - 1);
  return level;
}

/** Some of it is worth much less than half of a place that is famous for it. */
const valueOf = (level: number) => CONFIG.match.levels[level];
const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

function scoreWishes(trip: BudgetTrip, interests: readonly Interest[], month: Month): number {
  if (interests.length > 0) {
    const values = interests.map((interest) => valueOf(levelOf(trip, interest, month)));
    // Two wishes that are both met beat one that is met very well.
    return 0.75 * average(values) + 0.25 * Math.max(...values);
  }
  // Anything is fine, so a place with three good sides beats a place with one.
  const values = ALL_INTERESTS.map((interest) => valueOf(levelOf(trip, interest, month)));
  return average(values.sort((a, b) => b - a).slice(0, 3));
}

function scoreWeather(
  place: Place,
  month: Month,
  { interests, temperature }: Pick<Wishes, 'interests' | 'temperature'>,
): number {
  if (interests.includes('snow') && hasSnow(place, month)) return 1;
  const weather = weatherIn(place, month);
  const score = weather ? pleasant(weather) : 0.8;
  if (weather && temperature) {
    const { high } = weather;
    return score * (temperature === 'cool' ? 1 - between(high, 23, 32) : between(high, 14, 26));
  }
  const { inSeason, outOfSeason } = CONFIG.match.weather;
  return isInSeason(place, month)
    ? inSeason + (1 - inSeason) * score
    : Math.min(outOfSeason, score);
}

function scoreTime({ place, travelHours, daysThere }: BudgetTrip, days: number): number {
  const onTheWay = travelHours / (days * 24);
  const way = 1 - between(onTheWay, 0.1, 0.5);
  const isEnough = 0.75 + 0.25 * between(daysThere, place.minDays, place.fullDays);
  // After some days in a small town there is nothing new to see.
  const isNotTooLong = Math.min(1, (place.fullDays * CONFIG.match.longStay) / daysThere);
  return way * isEnough * isNotTooLong;
}

/** What people in this company mostly look for. */
export const COMPANY_LIKES: Record<Company, readonly Interest[]> = {
  alone: ['lively', 'adventure', 'heritage', 'spiritual'],
  couple: ['quiet', 'beach', 'mountain', 'nature'],
  friends: ['adventure', 'lively', 'beach'],
  family: ['nature', 'beach', 'lively'],
  parents: ['spiritual', 'heritage', 'nature'],
};

export const HIGH_PLACE_M = 3000;

function scoreCompany(trip: BudgetTrip, company: Company, month: Month): number {
  const { place, there } = trip;
  const best = Math.max(...COMPANY_LIKES[company].map((like) => levelOf(trip, like, month))) / 3;
  if (company !== 'family' && company !== 'parents') return 0.5 + 0.5 * best;

  const isHigh = place.altitudeM >= HIGH_PLACE_M;
  if (company === 'family') {
    const effort = { 1: 0, 2: 0.15, 3: 0.4 }[place.effort];
    const way = 0.3 * between(there.totals.hours, 10, 24);
    return Math.max(0, (place.children ? 1 : 0.55) - effort - way - (isHigh ? 0.4 : 0));
  }
  const effort = { 1: 0, 2: 0.3, 3: 0.8 }[place.effort];
  const way = 0.4 * between(there.totals.hours, 8, 20);
  return Math.max(0, 0.8 + 0.2 * best - effort - way - (isHigh ? 0.5 : 0));
}

/** A trip that takes the last rupee leaves nothing for a rainy day. */
const scoreMoney = ({ cost, moneyLeft }: BudgetTrip) =>
  1 - 0.5 * between(cost / (cost + moneyLeft), 0.75, 1);

/** Everything that we know about a place, as plain words with a space around each. */
const texts = new WeakMap<Place, string>();
function textOf(place: Place): string {
  const text =
    texts.get(place) ??
    ` ${[
      place.name,
      place.state,
      place.about,
      place.children,
      place.once?.what,
      place.entry?.cost === 0 && 'visa free',
      ...Object.values(place.offers).map(([, what]) => what),
    ].join(' ')} `
      .toLowerCase()
      .replace(/[^a-z]+/g, ' ');
  texts.set(place, text);
  return text;
}

/** "tiger" also finds "tigers". A short word like "tea" must be the whole word. */
export const hasWord = (place: Place, word: string) =>
  textOf(place).includes(word.length < 4 ? ` ${word} ` : ` ${word}`);

export function matchTrip(
  trip: BudgetTrip,
  wishes: Wishes,
  { days, month }: { days: number; month: Month },
): Match {
  const { interests, company, words = [] } = wishes;
  const { weights } = CONFIG.match;
  const wishWeight = interests.length > 0 ? weights.wishes : weights.appeal;
  const parts: Part[] = [
    { kind: 'wishes', score: scoreWishes(trip, interests, month), weight: wishWeight },
    { kind: 'weather', score: scoreWeather(trip.place, month, wishes), weight: weights.weather },
    { kind: 'time', score: scoreTime(trip, days), weight: weights.time },
    { kind: 'money', score: scoreMoney(trip), weight: weights.money },
  ];
  if (company) {
    const score = scoreCompany(trip, company, month);
    parts.push({ kind: 'company', score, weight: weights.company });
  }
  if (words.length > 0) {
    const score = words.filter((word) => hasWord(trip.place, word)).length / words.length;
    parts.push({ kind: 'words', score, weight: weights.words });
  }

  const total = parts.reduce((sum, { weight }) => sum + weight, 0);
  const score = parts.reduce((sum, part) => sum + part.score * part.weight, 0) / total;
  return {
    trip,
    parts,
    score: Math.max(0, 100 * score * weakest(parts) + getExtra(trip.place, wishes, month)),
  };
}

/** Points for and against a place that have nothing to do with the trip itself. */
function getExtra(place: Place, wishes: Wishes, month: Month): number {
  const { dislikes = [], wanted, isEasy } = wishes;
  const { extra } = CONFIG.match;
  const unwanted = Math.max(0, ...dislikes.map((interest) => place.offers[interest]?.[0] ?? 0));
  return (
    (wanted?.includes(place.id) ? extra.wanted : 0) -
    (place.closed?.partly?.includes(month) ? extra.partlyOpen : 0) -
    (unwanted / 3) * extra.unwanted -
    (isEasy ? ((place.effort - 1) / 2) * extra.effort : 0)
  );
}

/**
 * Nice beaches do not make up for heavy rain, or for a trip that is mostly spent on a train. So the
 * worse of the two pulls the whole score down.
 */
function weakest(parts: readonly Part[]): number {
  const { fine, least } = CONFIG.match.weakest;
  const worst = Math.min(
    ...parts.filter(({ kind }) => kind === 'weather' || kind === 'time').map(({ score }) => score),
  );
  return least + (1 - least) * between(worst, 0, fine);
}

/** A place with nothing of what the person asked for is no answer. */
export const meetsWishes = (
  trip: BudgetTrip,
  { interests, without = [] }: Wishes,
  month: Month,
): boolean =>
  !without.includes(trip.place.id) &&
  (interests.length === 0 || interests.some((interest) => levelOf(trip, interest, month) > 0));

/** Best first. */
export function rankTrips(
  trips: readonly BudgetTrip[],
  wishes: Wishes,
  when: { days: number; month: Month },
): Match[] {
  return trips
    .filter((trip) => meetsWishes(trip, wishes, when.month))
    .map((trip) => matchTrip(trip, wishes, when))
    .sort((a, b) => b.score - a.score || a.trip.cost - b.trip.cost);
}
