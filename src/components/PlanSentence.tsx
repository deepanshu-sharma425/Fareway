import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatRupees } from '@/engine/prosCons';
import type { Interest } from '@/engine/types';
import { t } from '@/i18n';
import { AREAS, BUDGETS, DAYS, HOTELS, LIKES, likesText, withValue } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { countText } from '@/lib/trip';

import { Button } from './Button';
import { KindIcon } from './KindIcon';
import { ChosenDot } from './Options';
import { Blank, BlankWord, Sentence } from './Sentence';
import type { SentenceSize } from './Sentence';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { FromBlank, MonthBlank, PeopleBlank } from './TripBlanks';
import { Txt } from './Txt';

interface Props {
  plan: Plan;
  onChange: (part: Partial<Plan>) => void;
  size?: SentenceSize;
  /** The page has another way to change what the person likes. */
  hideLikes?: boolean;
}

const GROUP_TEXT =
  'With {budget} each for {days} {area} from {city} in {month} for {people} in {hotel}';
const ALONE_TEXT = 'With {budget} for {days} {area} from {city} in {month} for {people} in {hotel}';

/** All answers in one sentence. Every coloured word can change, and the page follows at once. */
export function PlanSentence({ plan, onChange, size, hideLikes = false }: Props) {
  const blanks = {
    budget: (
      <Blank
        size={size}
        title="How much can each person spend?"
        columns={2}
        options={withValue(BUDGETS[plan.area ?? 'both'], plan.budget).map((value) => ({
          value,
          name: formatRupees(value),
        }))}
        selected={plan.budget}
        onSelect={(budget) => onChange({ budget })}
      />
    ),
    days: (
      <Blank
        size={size}
        title="How many days?"
        columns={3}
        options={withValue(DAYS, plan.days).map((value) => ({
          value,
          name: String(value),
          inSentence: countText(value, 'day'),
        }))}
        selected={plan.days}
        onSelect={(days) => onChange({ days })}
      />
    ),
    area: (
      <Blank
        size={size}
        title="India or another country?"
        options={AREAS}
        selected={plan.area}
        onSelect={(area) => onChange({ area })}
      />
    ),
    city: <FromBlank size={size} city={plan.from} />,
    month: (
      <MonthBlank size={size} selected={plan.month} onSelect={(month) => onChange({ month })} />
    ),
    people: (
      <PeopleBlank
        size={size}
        selected={plan.travellers}
        onSelect={(travellers) => onChange({ travellers })}
      />
    ),
    hotel: (
      <Blank
        size={size}
        title="What kind of hotel?"
        options={HOTELS}
        selected={plan.hotel}
        onSelect={(hotel) => onChange({ hotel })}
      />
    ),
    likes: (
      <LikesBlank size={size} selected={plan.likes} onSelect={(likes) => onChange({ likes })} />
    ),
  };
  const text = plan.travellers > 1 ? GROUP_TEXT : ALONE_TEXT;
  return <Sentence size={size} text={hideLikes ? text : `${text} for {likes}`} blanks={blanks} />;
}

function LikesBlank(props: {
  selected: readonly Interest[];
  onSelect: (likes: readonly Interest[]) => void;
  size?: SentenceSize;
}) {
  const { selected, onSelect, size } = props;
  const [open, setOpen] = useState(false);
  const title = 'What do you like?';
  const toggle = (like: Interest) =>
    onSelect(
      LIKES.map(({ value }) => value).filter(
        (value) => selected.includes(value) !== (value === like),
      ),
    );
  return (
    <>
      <BlankWord
        size={size}
        title={title}
        text={likesText(selected) || 'anything'}
        onPress={() => setOpen(true)}
      />
      <Sheet open={open} title={title} onClose={() => setOpen(false)}>
        <View role="group" accessibilityLabel={t(title)}>
          {LIKES.map(({ value, name }) => {
            const isSelected = selected.includes(value);
            return (
              <Tap
                key={value}
                accessibilityRole="checkbox"
                accessibilityLabel={name}
                aria-checked={isSelected}
                onPress={() => toggle(value)}
                style={styles.like}
              >
                <KindIcon kind={value} />
                <Txt
                  weight={isSelected ? 'bold' : 'regular'}
                  tone={isSelected ? 'accent' : 'ink'}
                  style={styles.name}
                >
                  {name}
                </Txt>
                {isSelected && <ChosenDot />}
              </Tap>
            );
          })}
        </View>
        <View style={styles.done}>
          <Button label="Done" onPress={() => setOpen(false)} />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  like: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: 20, lineHeight: 28 },
  done: { marginTop: 16 },
});
