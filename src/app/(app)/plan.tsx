import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { KindIcon } from '@/components/KindIcon';
import { Options } from '@/components/Options';
import { Page } from '@/components/Page';
import { Sentence, Words } from '@/components/Sentence';
import { Steps } from '@/components/Steps';
import { MonthBlank, PeopleBlank, START_QUESTION, starts } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { formatRupees } from '@/engine/prosCons';
import {
  AREAS,
  BUDGET_RANGE,
  BUDGETS,
  DAYS,
  KINDS,
  planParams,
  planText,
  readPlan,
  WISH_MAX_LENGTH,
} from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { hasServer } from '@/lib/server';
import { setStart, useStart } from '@/lib/start';
import { readNumber } from '@/lib/trip';
import { ease } from '@/theme';

const STEPS = 6;

/**
 * One question on each screen. An answer opens the next question as a new screen, so the back
 * button and the back swipe go to the question before.
 */
export default function PlanQuestions() {
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const plan = readPlan(params);
  // Only the first question fills in the city, so a link without one starts there.
  const step = params.from === plan.from ? readNumber(params.step, 1, STEPS, 1) : 1;

  function next(answer: Partial<Plan>) {
    // The second tap of a double tap comes when the next question is already open.
    if (!navigation.isFocused()) return;
    router.push({
      pathname: '/plan',
      params: { ...planParams({ ...plan, ...answer }), step: step + 1 },
    });
  }

  const questions = [
    <StartQuestion key="start" onAnswer={(from) => next({ from })} />,
    <DaysQuestion key="days" onAnswer={(days) => next({ days })} />,
    <KindQuestion key="kind" onAnswer={(tag) => next({ tag })} />,
    <AreaQuestion key="area" onAnswer={(area) => next({ area })} />,
    <BudgetQuestion key="budget" area={plan.area} onAnswer={(budget) => next({ budget })} />,
    <LastQuestion key="last" plan={plan} />,
  ];

  return (
    <Page
      action={
        <Txt tone="soft" aria-hidden>
          {step} of {STEPS}
        </Txt>
      }
    >
      <View style={styles.steps}>
        <Steps step={step} count={STEPS} />
      </View>
      {questions[step - 1]}
    </Page>
  );
}

function Question(props: { title: string; note?: string; children: ReactNode }) {
  const { title, note, children } = props;
  return (
    <>
      <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.titles}>
        <Txt accessibilityRole="header" size="display" weight="medium">
          {title}
        </Txt>
        {note && <Txt tone="soft">{note}</Txt>}
      </Animated.View>
      {children}
    </>
  );
}

/** Remembers the answer, so it is still marked when the person comes back. */
function useAnswer<T>(onAnswer: (value: T) => void, before?: T) {
  const [answer, setAnswer] = useState<T>();
  return {
    selected: answer ?? before,
    onSelect: (value: T) => {
      setAnswer(value);
      onAnswer(value);
    },
  };
}

function StartQuestion({ onAnswer }: { onAnswer: (from: string) => void }) {
  const start = useStart();
  const { selected, onSelect } = useAnswer(onAnswer, start ?? undefined);
  return (
    <Question title={START_QUESTION} note="Pick the city closest to you.">
      <Options
        label={START_QUESTION}
        options={starts}
        large
        selected={selected}
        onSelect={(from) => {
          setStart(from);
          onSelect(from);
        }}
      />
    </Question>
  );
}

const kinds = KINDS.map((kind) => ({ ...kind, icon: <KindIcon kind={kind.value} /> }));
const days = DAYS.map((value) => ({ value, name: String(value) }));

function DaysQuestion({ onAnswer }: { onAnswer: (days: number) => void }) {
  const title = 'How many days do you have?';
  return (
    <Question title={title} note="Count the days on the way too.">
      <Options label={title} options={days} columns={3} large {...useAnswer(onAnswer)} />
    </Question>
  );
}

function KindQuestion({ onAnswer }: { onAnswer: (tag: Plan['tag']) => void }) {
  const title = 'What kind of place?';
  return (
    <Question title={title}>
      <Options label={title} options={kinds} large {...useAnswer(onAnswer)} />
    </Question>
  );
}

function AreaQuestion({ onAnswer }: { onAnswer: (area: Plan['area']) => void }) {
  const title = 'India or another country?';
  return (
    <Question title={title}>
      <Options label={title} options={AREAS} large {...useAnswer(onAnswer)} />
    </Question>
  );
}

function BudgetQuestion(props: { area: Plan['area']; onAnswer: (budget: number) => void }) {
  const { area, onAnswer } = props;
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const title = 'How much can each person spend?';

  function submit() {
    // The message is below the field, where the keyboard would hide it.
    Keyboard.dismiss();
    const amount = Number(text.replace(/[₹,\s]/g, ''));
    const { min, max } = BUDGET_RANGE;
    if (Number.isInteger(amount) && amount >= min && amount <= max) onAnswer(amount);
    else setError(`Type an amount from ${formatRupees(min)} to ${formatRupees(max)}.`);
  }

  return (
    <Question title={title} note="For the whole trip: travel, hotel, food and visa.">
      <Options
        label={title}
        options={BUDGETS[area ?? 'both'].map((value) => ({ value, name: formatRupees(value) }))}
        columns={2}
        large
        {...useAnswer(onAnswer)}
      />
      <View style={styles.own}>
        <Field
          label="Another amount in rupees"
          value={text}
          onChangeText={(value) => {
            setText(value);
            setError('');
          }}
          error={error}
          inputMode="numeric"
          maxLength={9}
          returnKeyType="next"
          onSend={submit}
        />
      </View>
    </Question>
  );
}

function LastQuestion({ plan }: { plan: Plan }) {
  const [last, setLast] = useState({
    month: plan.month,
    travellers: plan.travellers,
  });
  const [wish, setWish] = useState('');
  const change = (part: Partial<typeof last>) => setLast((old) => ({ ...old, ...part }));

  return (
    <Question
      title="When do you go?"
      note={`${planText(plan)}, for ${formatRupees(plan.budget)} each.`}
    >
      <Animated.View entering={FadeInDown.duration(420).delay(80).easing(ease)} style={styles.last}>
        <Sentence>
          <Words>In</Words>
          <MonthBlank selected={last.month} onSelect={(month) => change({ month })} />
          <Words>for</Words>
          <PeopleBlank
            selected={last.travellers}
            onSelect={(travellers) => change({ travellers })}
          />
        </Sentence>
        {hasServer && (
          <Field
            label="Anything else? You can skip this"
            value={wish}
            onChangeText={setWish}
            placeholder="Snow, quiet, good for children"
            maxLength={WISH_MAX_LENGTH}
          />
        )}
        <Button
          label="Find my trip"
          onPress={() =>
            router.navigate({
              pathname: '/picks',
              params: {
                ...planParams({ ...plan, ...last }),
                ...(wish.trim() && { wish: wish.trim() }),
              },
            })
          }
        />
      </Animated.View>
    </Question>
  );
}

const styles = StyleSheet.create({
  steps: { marginTop: 8, marginBottom: 20 },
  titles: { marginBottom: 16, gap: 4 },
  own: { marginTop: 28 },
  last: { marginTop: 12, gap: 32 },
});
