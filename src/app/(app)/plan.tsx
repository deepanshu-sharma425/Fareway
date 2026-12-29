import { Redirect, router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AskBar } from '@/components/AskBar';
import { Button } from '@/components/Button';
import { COMPANY_ICONS, HOTEL_ICONS, seasonOf } from '@/components/drawings';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { useLook } from '@/components/Look';
import { Options } from '@/components/Options';
import { Question, SignPage, WayBack } from '@/components/Page';
import { PhotoTiles } from '@/components/PhotoTiles';
import { Stepper } from '@/components/Stepper';
import { Steps } from '@/components/Steps';
import { Tap } from '@/components/Tap';
import { TextLink } from '@/components/TextLink';
import { Txt } from '@/components/Txt';
import { findCity } from '@/data/network';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import type { Photo } from '@/data/photos';
import { formatRupees } from '@/engine/prosCons';
import type { Interest, Month } from '@/engine/types';
import { t } from '@/i18n';
import type { AskSearch } from '@/lib/ask';
import { countPlaces, prepareMatches } from '@/lib/matches';
import {
  AREAS,
  BUDGET_RANGE,
  BUDGETS,
  COMPANIES,
  DAYS,
  HOTELS,
  hotelText,
  LIKES,
  nightText,
  planParams,
  planText,
  readPlan,
  WISH_MAX_LENGTH,
} from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { hasServer } from '@/lib/server';
import { setStart } from '@/lib/start';
import { countText, MAX_TRAVELLERS, MONTH_NAMES, readNumber, thisMonth } from '@/lib/trip';
import { ease, radius } from '@/theme';

/** The first page of the app asks the first question: where are you now? */
const STEPS = 9;
const FIRST = 2;
/** The month and the people are known from here on, and nothing else changes the routes. */
const LIKES_STEP = 5;

/**
 * One question on each page. An answer opens the next question as a new page, so the back button
 * and the back swipe go to the question before.
 */
export default function PlanQuestions() {
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const plan = readPlan(params);
  const step = readNumber(params.step, FIRST, STEPS, FIRST);
  const [likes, setLikes] = useState(plan.likes);
  const { from, month, travellers } = plan;
  useEffect(
    () => (step < LIKES_STEP ? undefined : prepareMatches({ from, month, travellers })),
    [step, from, month, travellers],
  );
  // The plan would start in Delhi, and nobody said that.
  if (params.from !== plan.from) return <Redirect href="/" />;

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
    <MonthQuestion key="month" onAnswer={(month) => next({ month })} />,
    <CompanyQuestion key="company" onAnswer={next} />,
    <LikesQuestion key="likes" selected={likes} onChange={setLikes} />,
    <AreaQuestion key="area" onAnswer={(area) => next({ area })} />,
    <HotelQuestion key="hotel" plan={plan} onAnswer={(hotel) => next({ hotel })} />,
    <BudgetQuestion key="budget" plan={plan} onAnswer={(budget) => next({ budget })} />,
    <LastQuestion key="last" plan={plan} />,
  ];
  const question = questions[step - FIRST];

  return (
    <SignPage
      bar={
        <>
          <WayBack />
          <Steps step={step} count={STEPS} />
          <Txt size="small" weight="semibold" aria-hidden style={styles.step}>
            {`${step}/${STEPS}`}
          </Txt>
        </>
      }
      foot={
        question.key === 'likes' && (
          <Button
            label={
              likes.length > 0
                ? t('Next, {count} chosen', { count: likes.length })
                : 'Anything is fine'
            }
            onPress={() => next({ likes })}
          />
        )
      }
    >
      {question}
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

const days = DAYS.map((value) => ({ value, name: String(value) }));

function DaysQuestion({ plan, onAnswer }: { plan: Plan; onAnswer: (days: number) => void }) {
  const title = 'How many days do you have?';
  const from = t(findCity(plan.from)?.name ?? '');
  return (
    <>
      <Question
        title={title}
        note={t('From {place}. Count the days on the way too.', { place: from })}
      />
      <Options label={title} options={days} columns={4} large {...useAnswer(onAnswer)} />
      <Animated.View
        entering={FadeInDown.duration(420).delay(320).easing(ease)}
        style={styles.other}
      >
        {hasServer && <AskBar onUnderstood={(answer, text) => openAnswer(answer, text, plan)} />}
        <TextLink href="/compare">I know where I want to go</TextLink>
      </Animated.View>
    </>
  );
}

/** Opens what the AI understood. It only fills in the search, and the engine does the rest. */
function openAnswer(answer: AskSearch, text: string, plan: Plan) {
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
  const { budget, days: length, likes, company, hotel, area } = answer;
  router.push({
    pathname: '/picks',
    params: planParams({
      ...plan,
      ...shared,
      budget: budget ?? plan.budget,
      days: length ?? plan.days,
      hotel: hotel ?? plan.hotel,
      likes,
      company,
      area,
      // "Tigers" or "not Goa" is in no field, but it counts.
      wish: text.slice(0, WISH_MAX_LENGTH),
    }),
  });
}

function MonthQuestion({ onAnswer }: { onAnswer: (month: Month) => void }) {
  const title = 'When do you go?';
  // From this month on, because most people plan the next few months.
  const first = thisMonth();
  const months = MONTH_NAMES.map((_, index) => (((first - 1 + index) % 12) + 1) as Month);
  return (
    <>
      <Question title={title} note="The weather decides a lot, so pick the month first." />
      <Options
        label={title}
        options={months.map((value) => ({
          value,
          name: MONTH_NAMES[value - 1].slice(0, 3),
          fullName: MONTH_NAMES[value - 1],
          detail: seasonOf(value).name,
          icon: seasonOf(value).icon,
        }))}
        columns={3}
        large
        {...useAnswer(onAnswer)}
      />
    </>
  );
}

const companies = COMPANIES.map((company) => ({ ...company, icon: COMPANY_ICONS[company.value] }));

function CompanyQuestion({ onAnswer }: { onAnswer: (answer: Partial<Plan>) => void }) {
  const title = 'Who is going?';
  const answer = useAnswer((company: Plan['company']) =>
    onAnswer({
      company,
      travellers: COMPANIES.find(({ value }) => value === company)?.people ?? 1,
    }),
  );
  return (
    <>
      <Question title={title} />
      <Options label={title} options={companies} large {...answer} />
    </>
  );
}

/** A photo that shows what each of them looks like. */
const LIKE_PHOTOS: Record<Interest, Photo> = {
  mountain: PLACE_PHOTOS.manali,
  beach: PLACE_PHOTOS.goa,
  snow: PLACE_PHOTOS.gulmarg,
  nature: PLACE_PHOTOS.corbett,
  heritage: PLACE_PHOTOS.jaisalmer,
  spiritual: PLACE_PHOTOS.varanasi,
  adventure: SIGHTS.bir[0].photo,
  food: SIGHTS.hyderabad[2].photo,
  lively: PLACE_PHOTOS.bangkok,
  quiet: PLACE_PHOTOS.alappuzha,
  close: PLACE_PHOTOS.nainital,
};
const likeOptions = LIKES.map(({ value, name }) => ({ value, name, photo: LIKE_PHOTOS[value] }));

function LikesQuestion(props: {
  selected: readonly Interest[];
  onChange: (likes: readonly Interest[]) => void;
}) {
  const { selected, onChange } = props;
  const title = 'What do you like?';
  return (
    <>
      <Question title={title} note="Pick as many as you want." />
      <PhotoTiles
        label={title}
        options={likeOptions}
        selected={selected}
        onSelect={(like) =>
          onChange(
            selected.includes(like)
              ? selected.filter((item) => item !== like)
              : [...selected, like],
          )
        }
      />
    </>
  );
}

const AREA_PHOTOS = [PLACE_PHOTOS.agra, PLACE_PHOTOS.bali, PLACE_PHOTOS.udaipur];
const areas = AREAS.map(({ name }, index) => ({ value: name, name, photo: AREA_PHOTOS[index] }));

function AreaQuestion({ onAnswer }: { onAnswer: (area: Plan['area']) => void }) {
  const title = 'India or another country?';
  return (
    <>
      <Question title={title} />
      <PhotoTiles
        isWide
        label={title}
        options={areas}
        onSelect={(name) => onAnswer(AREAS.find((area) => area.name === name)?.value ?? null)}
      />
    </>
  );
}

function HotelQuestion(props: { plan: Plan; onAnswer: (hotel: Plan['hotel']) => void }) {
  const { plan, onAnswer } = props;
  const title = 'What kind of hotel?';
  return (
    <>
      <Question
        title={title}
        note="For one person and one night, in most places. Our own estimate."
      />
      <Options
        label={title}
        options={HOTELS.map(({ value, name }) => ({
          value,
          name,
          detail: nightText(plan, value),
          icon: HOTEL_ICONS[value],
        }))}
        large
        {...useAnswer(onAnswer)}
      />
    </>
  );
}

function BudgetQuestion({ plan, onAnswer }: { plan: Plan; onAnswer: (budget: number) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const title = 'How much can each person spend?';
  const amounts = BUDGETS[plan.area ?? 'both'];
  const key = JSON.stringify(planParams(plan));
  const counts = useMemo(() => countPlaces(readPlan(JSON.parse(key)), amounts), [key, amounts]);

  function submit() {
    // The message is below the field, where the keyboard would hide it.
    Keyboard.dismiss();
    const amount = Number(text.replace(/[₹,\s]/g, ''));
    const { min, max } = BUDGET_RANGE;
    if (Number.isInteger(amount) && amount >= min && amount <= max) onAnswer(amount);
    else {
      setError(
        t('Type an amount from {min} to {max}.', {
          min: formatRupees(min),
          max: formatRupees(max),
        }),
      );
    }
  }

  return (
    <>
      <Question
        title={title}
        note={t('For the whole trip: travel, {hotel}, food and visa.', {
          hotel: hotelText(plan.hotel),
        })}
      />
      <Options
        label={title}
        options={amounts.map((value, index) => ({
          value,
          name: formatRupees(value),
          detail: counts[index] > 0 ? countText(counts[index], 'place') : 'too little',
          share: counts[index] / Math.max(1, ...counts),
        }))}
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
  const [travellers, setTravellers] = useState(plan.travellers);
  const [wish, setWish] = useState('');

  return (
    <>
      <Question
        title="Anything else?"
        note={t('{plan}, in {month}, for {budget} each.', {
          plan: planText(plan),
          month: t(MONTH_NAMES[plan.month - 1]),
          budget: formatRupees(plan.budget),
        })}
      />
      <Animated.View entering={FadeInDown.duration(420).delay(80).easing(ease)} style={styles.last}>
        <Stepper
          label="How many people?"
          value={travellers}
          min={1}
          max={MAX_TRAVELLERS}
          onChange={setTravellers}
        />
        <View>
          <Field
            label="Tell us more, or skip this"
            value={wish}
            onChangeText={setWish}
            placeholder="Tigers, no flights, not Goa"
            maxLength={WISH_MAX_LENGTH}
          />
          <View style={styles.wishes}>
            {WISHES.map((idea) => (
              <Idea key={idea} text={idea} wish={wish} onChange={setWish} />
            ))}
          </View>
        </View>
        <Button
          label="Find my trip"
          onPress={() =>
            router.navigate({
              pathname: '/picks',
              params: planParams({ ...plan, travellers, wish: wish.trim() }),
            })
          }
        />
      </Animated.View>
    </>
  );
}

/** The app understands all of these without the AI too. */
const WISHES = [
  'No flights',
  'No crowds',
  'Not much walking',
  'Cool weather',
  'Trekking',
  'Tigers',
];

/** A tap writes the words, and one more takes them out again. */
function Idea(props: { text: string; wish: string; onChange: (wish: string) => void }) {
  const { text, wish, onChange } = props;
  const look = useLook();
  const words = t(text);
  const parts = wish
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const isIn = parts.some((part) => part.toLowerCase() === words.toLowerCase());
  return (
    <Tap
      accessibilityRole="checkbox"
      accessibilityLabel={text}
      aria-checked={isIn}
      onPress={() =>
        onChange(
          (isIn
            ? parts.filter((part) => part.toLowerCase() !== words.toLowerCase())
            : [...parts, words]
          )
            .join(', ')
            .slice(0, WISH_MAX_LENGTH),
        )
      }
      style={[styles.idea, { backgroundColor: isIn ? look.button : look.surface }]}
    >
      <Icon name={isIn ? 'check' : 'plus'} size={17} tint={isIn ? look.onButton : look.accent} />
      <Txt size="small" weight="semibold" tone={isIn ? 'onButton' : 'ink'}>
        {text}
      </Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  step: { fontVariant: ['tabular-nums'] },
  other: { marginTop: 32, gap: 12 },
  last: { marginTop: 8, gap: 24 },
  wishes: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  idea: {
    height: 42,
    paddingLeft: 12,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.control,
  },
});
