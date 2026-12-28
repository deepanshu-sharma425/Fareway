import { t } from '@/i18n';

import { isInSeason } from './budget';
import type { BudgetTrip } from './budget';
import { COMPANY_LIKES, levelOf } from './match';
import type { Match, PartKind, Wishes } from './match';
import { formatRupees } from './prosCons';
import type { Company, Interest, Month, Place } from './types';
import { hasSnow, weatherIn, weatherText } from './weather';

/** Why a trip fits, in sentences. Every one of them comes from our own data. */

export const INTEREST_NAMES: Record<Interest, string> = {
  mountain: 'Mountains',
  snow: 'Snow',
  beach: 'Beaches',
  nature: 'Nature',
  adventure: 'Adventure',
  heritage: 'History',
  spiritual: 'Spiritual places',
  food: 'Food',
  lively: 'City life',
  quiet: 'Peace and quiet',
  close: 'Close to home',
};

export const COMPANY_NAMES: Record<Company, string> = {
  alone: 'On your own',
  couple: 'For two',
  friends: 'With friends',
  family: 'With children',
  parents: 'With parents',
};

export interface Reason {
  kind: PartKind;
  title: string;
  text: string;
  /** 0 to 1. */
  score: number;
}

/** Snow has its own season, often outside the best months for everything else. */
export const isSnowTrip = (place: Place, { interests }: Wishes, month: Month) =>
  interests.includes('snow') && hasSnow(place, month);

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const rounded = (value: number) => Math.round(value * 10) / 10;

/** What the place has of the things that this person likes, the best first. */
function listOffers(trip: BudgetTrip, interests: readonly Interest[], month: Month): string[] {
  const { offers } = trip.place;
  return interests
    .map((interest) => ({ what: offers[interest]?.[1], level: levelOf(trip, interest, month) }))
    .filter(({ what, level }) => what && level > 0)
    .sort((a, b) => b.level - a.level)
    .map(({ what }) => t(what!));
}

const allOf = ({ place }: BudgetTrip) => Object.keys(place.offers) as Interest[];

/**
 * One sentence for the card, such as "Snow games in the Solang valley, and snow peaks above the
 * Beas valley". It names what the person asked for first.
 */
export function summaryOf(trip: BudgetTrip, { interests, company }: Wishes, month: Month): string {
  const wanted = listOffers(trip, interests, month);
  const liked = company ? listOffers(trip, COMPANY_LIKES[company], month) : [];
  const [first, second] = [
    ...new Set([...wanted, ...liked, ...listOffers(trip, allOf(trip), month)]),
  ];
  if (!first) return t(trip.place.about);
  return second
    ? t('{first}, and {second}.', { first: capital(first), second })
    : t('{first}.', { first: capital(first) });
}

function wishText(trip: BudgetTrip, interests: readonly Interest[], month: Month): string {
  if (interests.length === 0) {
    return listOffers(trip, allOf(trip), month)
      .slice(0, 3)
      .map((what) => t('{first}.', { first: capital(what) }))
      .join(' ');
  }
  return interests
    .map((interest) => {
      const name = t(INTEREST_NAMES[interest]);
      if (interest === 'close') return '';
      const what = levelOf(trip, interest, month) > 0 && trip.place.offers[interest]?.[1];
      if (what) return t('{name}: {what}.', { name, what: t(what) });
      return interest === 'snow'
        ? t('No snow in this month.')
        : t('{name}: not much of it here.', { name });
    })
    .filter(Boolean)
    .join(' ');
}

function companyText(trip: BudgetTrip, company: Company, month: Month): string {
  const { children, effort, altitudeM } = trip.place;
  if (company === 'family') {
    return children
      ? t('{first}.', { first: capital(t(children)) })
      : t('Nothing special for children that we know of.');
  }
  if (company === 'parents') {
    const walking = t(
      { 1: 'Little walking', 2: 'Many steps or short hikes', 3: 'A long walk uphill' }[effort],
    );
    return altitudeM >= 2500
      ? t('{walking}, at {height} m.', { walking, height: altitudeM.toLocaleString('en-IN') })
      : t('{first}.', { first: walking });
  }
  const [first] = listOffers(trip, COMPANY_LIKES[company], month);
  return first ? t('{first}.', { first: capital(first) }) : t('Nothing special that we know of.');
}

function seasonNote(place: Place, wishes: Wishes, month: Month): string {
  if (isInSeason(place, month)) return '';
  if (isSnowTrip(place, wishes, month)) return ` ${t('This is the season for snow.')}`;
  return ` ${t('Not the best time of the year.')}`;
}

export function getReasons(
  match: Match,
  wishes: Wishes,
  month: Month,
  monthName: string,
): Reason[] {
  const { trip, parts } = match;
  const { place, daysThere, there, moneyLeft, cost } = trip;
  const weather = weatherIn(place, month);
  const hours = rounded(there.totals.hours);
  const texts: Record<PartKind, { title: string; text: string }> = {
    wishes: {
      title: wishes.interests.length > 0 ? 'Your wishes' : 'What is there',
      text: wishText(trip, wishes.interests, month),
    },
    weather: {
      title: t('Weather in {month}', { month: monthName }),
      text: weather
        ? t('{first}.', { first: capital(weatherText(weather, hasSnow(place, month))) }) +
          seasonNote(place, wishes, month)
        : '',
    },
    time: {
      title: 'Time',
      text: t('{days} days there, and {hours} hours each way.', {
        days: rounded(Math.max(0, daysThere)),
        hours,
      }),
    },
    company: {
      title: wishes.company ? COMPANY_NAMES[wishes.company] : '',
      text: wishes.company ? companyText(trip, wishes.company, month) : '',
    },
    money: {
      title: 'Money',
      text:
        moneyLeft >= 0
          ? t('{left} of {budget} left for shopping and surprises.', {
              left: formatRupees(moneyLeft),
              budget: formatRupees(cost + moneyLeft),
            })
          : t('{price} more than you want to spend.', { price: formatRupees(-moneyLeft) }),
    },
    words: { title: '', text: '' },
  };
  const order: readonly PartKind[] = ['wishes', 'weather', 'time', 'company', 'money'];
  return order.flatMap((kind) => {
    const part = parts.find((item) => item.kind === kind);
    return part && texts[kind].text ? [{ kind, ...texts[kind], score: part.score }] : [];
  });
}

/** Thick fog lies over the plains between the Punjab and Bihar. */
const isFoggy = ({ lat, lon, altitudeM }: { lat: number; lon: number; altitudeM: number }) =>
  lat > 24.5 && lat < 32.8 && lon > 74 && lon < 88.5 && altitudeM < 400;

/** What to know before booking, the most important first. */
export function getCautions({ place, there }: BudgetTrip, month: Month): string[] {
  const { closed, careful } = place;
  const isClosedNow = closed?.months.includes(month) || closed?.partly?.includes(month);
  const hasFog =
    (month === 12 || month === 1) &&
    there.legs.some(
      ({ connection, from, to }) =>
        (connection.mode === 'train' || connection.mode === 'flight') &&
        (isFoggy(from) || isFoggy(to)),
    );
  return [
    isClosedNow && closed?.why,
    careful,
    hasFog &&
      'Thick fog often delays trains and flights in the north in December and January. Leave some time between them.',
  ].filter((text): text is string => Boolean(text));
}
