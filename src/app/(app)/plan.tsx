import { Redirect, router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AskBar } from '@/components/AskBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Options } from '@/components/Options';
import { BackButton, Question, SignPage } from '@/components/Page';
import { PhotoTiles } from '@/components/PhotoTiles';
import { Sentence, Words } from '@/components/Sentence';
import { Steps } from '@/components/Steps';
import { TextLink } from '@/components/TextLink';
import { MonthBlank, PeopleBlank } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { findCity } from '@/data/network';
import { PLACE_PHOTOS } from '@/data/photos';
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
import type { AskSearch } from '@/lib/ask';
import { setStart } from '@/lib/start';
import { readNumber } from '@/lib/trip';
import { ease } from '@/theme';

/** The first page of the app asks the first question: where are you now? */
const STEPS = 6;
const FIRST = 2;

/**
 * One question on each page. An answer opens the next question as a new page, so the back button
 * and the back swipe go to the question before.
 */
export default function PlanQuestions() {
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const plan = readPlan(params);
  // The plan would start in Delhi, and nobody said that.
  if (params.from !== plan.from) return <Redirect href="/" />;
  const step = readNumber(params.step, FIRST, STEPS, FIRST);

  function next(answer: Partial<Plan>) {
    // The second tap of a double tap comes when the next question is already open.
    if (!navigation.isFocused()) return;
    router.push({
      pathname: '/plan',
      params: { ...planParams({ ...plan, ...answer }), step: step + 1 },
    });
  }

  const questions = [
    <DaysQuestion key="days" plan={plan} onAnswer={(days) => next({ days })} />,
    <KindQuestion key="kind" onAnswer={(tag) => next({ tag })} />,
    <AreaQuestion key="area" onAnswer={(area) => next({ area })} />,
    <BudgetQuestion key="budget" area={plan.area} onAnswer={(budget) => next({ budget })} />,
    <LastQuestion key="last" plan={plan} />,
  ];

  return (
    <SignPage
      bar={
        <>
          <BackButton />
          <Txt tone="soft" aria-hidden>
            {step} of {STEPS}
          </Txt>
        </>
      }
    >
      <Steps step={step} count={STEPS} />
      {questions[step - FIRST]}
    </SignPage>
  );
}

/** Remembers the answer, so it is still marked when the person comes back. */
function useAnswer<T>(onAnswer: (value: T) => void) {
  const [selected, setAnswer] = useState<T>();
  return {
    selected,
    onSelect: (value: T) => {
      setAnswer(value);
      onAnswer(value);
    },
  };
}

/** A place that shows what each kind looks like. */
const KIND_PLACES = {
  mountain: 'manali',
  beach: 'goa',
  heritage: 'jaisalmer',
  spiritual: 'varanasi',
  weekend: 'nainital',
  any: 'bali',
};
const kinds = KINDS.map(({ value, name }) => ({
  value,
  name,
  photo: PLACE_PHOTOS[KIND_PLACES[value ?? 'any']],
}));
const days = DAYS.map((value) => ({ value, name: String(value) }));

function DaysQuestion({ plan, onAnswer }: { plan: Plan; onAnswer: (days: number) => void }) {
  const title = 'How many days do you have?';
  const from = findCity(plan.from)?.name;
  return (
    <>
      <Question title={title} note={`From ${from}. Count the days on the way too.`} />
      <Options label={title} options={days} columns={4} large {...useAnswer(onAnswer)} />
      <Animated.View
        entering={FadeInDown.duration(420).delay(320).easing(ease)}
        style={styles.other}
      >
        {hasServer && <AskBar onUnderstood={(answer) => openAnswer(answer, plan)} />}
        <TextLink href="/compare">I know where I want to go</TextLink>
      </Animated.View>
    </>
  );
}

/** Opens what the AI understood. It only fills in the search, and the engine does the rest. */
function openAnswer(answer: AskSearch, plan: Plan) {
  const from = answer.from ?? plan.from;
  setStart(from);
  const shared = {
    from,
    month: answer.month ?? plan.month,
    travellers: answer.travellers ?? plan.travellers,
  };
  if (answer.kind === 'trip') {
    const { to, filter } = answer;
    router.push({ pathname: '/routes', params: { ...shared, to, filter: filter ?? 'mix' } });
    return;
  }
  const { budget, days, tag, area } = answer;
  router.push({
    pathname: '/explore',
    params: {
      ...shared,
      ...(budget !== null && { budget }),
      ...(days !== null && { days }),
      ...(tag !== null && { tag }),
      ...(area !== null && { area }),
    },
  });
}

function KindQuestion({ onAnswer }: { onAnswer: (tag: Plan['tag']) => void }) {
  const title = 'What kind of place?';
  return (
    <>
      <Question title={title} />
      <PhotoTiles label={title} options={kinds} {...useAnswer(onAnswer)} />
    </>
  );
}

function AreaQuestion({ onAnswer }: { onAnswer: (area: Plan['area']) => void }) {
  const title = 'India or another country?';
  return (
    <>
      <Question title={title} />
      <Options label={title} options={AREAS} large {...useAnswer(onAnswer)} />
    </>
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
    <>
      <Question title={title} note="For the whole trip: travel, hotel, food and visa." />
      <Options
        label={title}
        options={BUDGETS[area ?? 'both'].map((value) => ({ value, name: formatRupees(value) }))}
        columns={2}
        large
        {...useAnswer(onAnswer)}
      />
      <View style={styles.other}>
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
    </>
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
    <>
      <Question
        title="When do you go?"
        note={`${planText(plan)}, for ${formatRupees(plan.budget)} each.`}
      />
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
    </>
  );
}

const styles = StyleSheet.create({
  other: { marginTop: 32, gap: 12 },
  last: { marginTop: 8, gap: 32 },
});
