import type { Month } from '@/engine/types';
import { MAX_TRAVELLERS, MONTH_NAMES, peopleText, STARTS } from '@/lib/trip';

import { Blank } from './Sentence';

/** The inputs that the trip search and the budget search share. */

interface Props<T> {
  selected: T;
  onSelect: (value: T) => void;
}

const starts = STARTS.map(({ id, name }) => ({ value: id, name }));
const months = MONTH_NAMES.map((name, index) => ({
  value: (index + 1) as Month,
  name: name.slice(0, 3),
  inSentence: name,
}));
const people = Array.from({ length: MAX_TRAVELLERS }, (_, index) => ({
  value: index + 1,
  name: String(index + 1),
  inSentence: peopleText(index + 1),
}));

export const FromBlank = (props: Props<string>) => (
  <Blank title="Where do you start?" options={starts} {...props} />
);

export const MonthBlank = (props: Props<Month>) => (
  <Blank title="Which month?" options={months} columns={3} {...props} />
);

export const PeopleBlank = (props: Props<number>) => (
  <Blank title="How many people?" options={people} columns={3} {...props} />
);
