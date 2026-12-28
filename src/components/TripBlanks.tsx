import { router } from 'expo-router';

import { findCity } from '@/data/network';
import type { Month } from '@/engine/types';
import { MAX_TRAVELLERS, MONTH_NAMES, peopleText } from '@/lib/trip';

import { Blank, BlankWord } from './Sentence';
import type { SentenceSize } from './Sentence';

/** The inputs that the trip search and the budget search share. */

interface Props<T> {
  selected: T;
  onSelect: (value: T) => void;
  size?: SentenceSize;
}

export const START_QUESTION = 'Where are you now?';
const months = MONTH_NAMES.map((name, index) => ({
  value: (index + 1) as Month,
  name: name.slice(0, 3),
  inSentence: name,
}));
/** Not a constant, because the language can change. */
const listPeople = () =>
  Array.from({ length: MAX_TRAVELLERS }, (_, index) => ({
    value: index + 1,
    name: String(index + 1),
    inSentence: peopleText(index + 1),
  }));

/** There are thousands of cities, so they have a page of their own. It changes useStart. */
export const FromBlank = ({ city, size }: { city: string; size?: SentenceSize }) => (
  <BlankWord
    size={size}
    title={START_QUESTION}
    text={findCity(city)?.name ?? ''}
    onPress={() => router.push({ pathname: '/place', params: { change: 1 } })}
  />
);

export const MonthBlank = (props: Props<Month>) => (
  <Blank title="Which month?" options={months} columns={3} {...props} />
);

export const PeopleBlank = (props: Props<number>) => (
  <Blank title="How many people?" options={listPeople()} columns={3} {...props} />
);
