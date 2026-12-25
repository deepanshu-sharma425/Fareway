import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { CostLines } from '@/components/CostLines';
import { Page } from '@/components/Page';
import { moneyText } from '@/components/PlaceRow';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { MonthBlank } from '@/components/TripBlanks';
import { textStyle, Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { findTimeProblem, isInSeason, planPlace } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { ALTITUDE_NOTE, formatRupees, hasAltitudeRisk } from '@/engine/prosCons';
import { findPlace } from '@/engine/searchTrip';
import type { Mode, Month } from '@/engine/types';
import { DAYS, readPlan, withValue } from '@/lib/plan';
import {
  countText,
  daysText,
  hoursText,
  MODE_NAMES,
  MONTH_NAMES,
  monthsText,
  peopleText,
  readTrip,
} from '@/lib/trip';
import { color, ease } from '@/theme';

const MAX_DAYS = 45;

export default function TripCosts() {
  const params = useLocalSearchParams();
  const place = findPlace(network, readTrip(params).to);
  const [plan] = useState(() => readPlan(params));
  const [month, setMonth] = useState(plan.month);
  /** The days that the person chose, and the ones that they added for a slower way. */
  const [days, setDays] = useState(plan.days);
  const [extraDays, setExtraDays] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);

  const { from, budget, travellers } = plan;
  const { chosen, current } = useMemo(() => {
    const query = { from, budget, travellers, month };
    return {
      chosen: planPlace(network, { ...query, days }, place),
      current: planPlace(network, { ...query, days: days + extraDays }, place),
    };
  }, [from, budget, travellers, month, days, extraDays, place]);

  const sentence = (
    <View style={styles.sentence}>
      <Sentence>
        <Words>{`${place.name} for`}</Words>
        <Blank
          title="How many days?"
          columns={3}
          options={withValue(DAYS, days + extraDays).map((value) => ({
            value,
            name: String(value),
            inSentence: countText(value, 'day'),
          }))}
          selected={days + extraDays}
          onSelect={(value) => {
            setDays(value);
            setExtraDays(0);
          }}
        />
        <Words>in</Words>
        <MonthBlank
          selected={month}
          onSelect={(value: Month) => {
            setMonth(value);
            setExtraDays(0);
          }}
        />
      </Sentence>
      <Txt tone="soft" style={styles.start}>
        From {findPlace(network, from).name}, {peopleText(travellers)}
      </Txt>
    </View>
  );

  if (!chosen || !current) {
    return (
      <Page>
        {sentence}
        <Txt size="title">
          No route to {place.name} is open in {MONTH_NAMES[month - 1]}. Try another month.
        </Txt>
      </Page>
    );
  }

  const trip = current.ways.find((way) => way.mode === mode) ?? current.best;
  const problem = findTimeProblem(trip, current, chosen.best.daysThere);

  return (
    <Page>
      {sentence}
      <Total trip={trip} budget={budget} travellers={travellers} />

      <Section title="How to get there">
        <View accessibilityRole="radiogroup" accessibilityLabel="How to get there">
          {current.ways.map((way) => (
            <WayRow
              key={way.mode}
              way={way}
              isSelected={way.mode === trip.mode}
              onSelect={() => setMode(way.mode)}
            />
          ))}
        </View>
        <View key={trip.mode} style={styles.line}>
          <RouteLine legs={trip.there.legs} />
          <Txt size="small" tone="soft">
            {trip.there.legs
              .map(({ connection, to }) => `${connection.label} to ${to.name}`)
              .join(', then ')}
          </Txt>
        </View>
      </Section>

      {problem && (
        <TimeProblemNote
          trip={trip}
          faster={problem.faster}
          extraHours={problem.extraHours}
          extraDays={problem.extraDays}
          withDays={
            planPlace(
              network,
              { from, budget, travellers, month, days: days + extraDays + problem.extraDays },
              place,
            )?.ways.find((way) => way.mode === trip.mode) ?? null
          }
          canAddDays={days + extraDays + problem.extraDays <= MAX_DAYS}
          onChangeWay={setMode}
          onAddDays={() => {
            setMode(trip.mode);
            setExtraDays(extraDays + problem.extraDays);
          }}
        />
      )}
      {!problem && extraDays > 0 && (
        <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.added}>
          <Txt>
            {countText(extraDays, 'day')} added. You have {daysText(trip.daysThere)} in {place.name}
            .
          </Txt>
          <Tap onPress={() => setExtraDays(0)} style={styles.undo}>
            <Txt weight="medium" tone="green">
              Go back to {countText(days, 'day')}
            </Txt>
          </Tap>
        </Animated.View>
      )}

      <Section title="Cost for each person">
        <CostLines lines={costLines(trip, days + extraDays)} />
        <View style={styles.sum}>
          <Txt weight="semibold">Total</Txt>
          <Txt weight="semibold" style={styles.tabular}>
            {formatRupees(trip.cost)}
          </Txt>
        </View>
        <Txt size="small" tone="soft">
          Our estimate for simple hotels and food. Check prices before you book.
        </Txt>
      </Section>

      <Section title="Good to know">
        <Txt>{place.about}</Txt>
        {hasAltitudeRisk(trip.there) && (
          <Txt>
            {ALTITUDE_NOTE.text}. <Txt tone="soft">{ALTITUDE_NOTE.detail}</Txt>
          </Txt>
        )}
        <Txt>
          {isInSeason(place, month)
            ? `${MONTH_NAMES[month - 1]} is a good month for ${place.name}.`
            : `${MONTH_NAMES[month - 1]} is not the best month. Better: ${monthsText(place.bestMonths)}.`}
        </Txt>
        {place.entry && <EntryRule rule={place.entry.rule} source={place.entry.source} />}
      </Section>

      <Link
        href={{ pathname: '/routes', params: { from, to: place.id, month, travellers } }}
        style={linkStyle}
      >
        Compare all routes to {place.name}
      </Link>
    </Page>
  );
}

function Total(props: { trip: BudgetTrip; budget: number; travellers: number }) {
  const { trip, budget, travellers } = props;
  const { cost, moneyLeft } = trip;
  return (
    <View accessibilityLiveRegion="polite" style={styles.total}>
      <Txt weight="medium" style={styles.cost}>
        {formatRupees(cost)}
      </Txt>
      <Txt tone={moneyLeft >= 0 ? 'green' : 'red'}>
        {moneyLeft >= 0
          ? `${moneyText(moneyLeft)} from ${formatRupees(budget)} each`
          : `${formatRupees(-moneyLeft)} over your budget of ${formatRupees(budget)} each`}
      </Txt>
      {travellers > 1 && (
        <Txt tone="soft">
          Per person. {formatRupees(cost * travellers)} for {peopleText(travellers)}
        </Txt>
      )}
    </View>
  );
}

function WayRow(props: { way: BudgetTrip; isSelected: boolean; onSelect: () => void }) {
  const { way, isSelected, onSelect } = props;
  const name = MODE_NAMES[way.mode];
  return (
    <Tap accessibilityRole="radio" aria-checked={isSelected} onPress={onSelect} style={styles.way}>
      <View style={[styles.dot, isSelected && styles.dotOn]} />
      <View style={styles.wayTexts}>
        <Txt weight={isSelected ? 'semibold' : 'regular'}>
          {name[0].toUpperCase() + name.slice(1)}
        </Txt>
        <Txt size="small" tone="soft">
          {hoursText(way.there.totals.hours)} each way, {daysText(way.daysThere)} there
        </Txt>
      </View>
      <Txt tone={way.overBudget ? 'red' : 'ink'} style={styles.tabular}>
        {formatRupees(way.cost)}
      </Txt>
    </Tap>
  );
}

/** A slower way costs time at the place. The person picks: another way, or more days. */
function TimeProblemNote(props: {
  trip: BudgetTrip;
  faster: BudgetTrip | null;
  extraHours: number;
  extraDays: number;
  /** The same way with the extra days. */
  withDays: BudgetTrip | null;
  canAddDays: boolean;
  onChangeWay: (mode: Mode) => void;
  onAddDays: () => void;
}) {
  const { trip, faster, extraHours, extraDays, withDays, canAddDays } = props;
  const { place, daysThere } = trip;
  const way = MODE_NAMES[trip.mode];
  const left =
    daysThere <= 0 ? `no time in ${place.name}` : `only ${daysText(daysThere)} in ${place.name}`;

  return (
    <Animated.View
      key={trip.mode}
      entering={FadeInDown.duration(420).easing(ease)}
      layout={LinearTransition.duration(300).easing(ease)}
      accessibilityLiveRegion="polite"
      style={styles.problem}
    >
      <Txt size="title" weight="medium">
        {faster ? `This takes ${hoursText(extraHours)} longer` : 'This needs more days'}
      </Txt>
      <Txt>
        {faster
          ? `There and back by ${way} instead of by ${MODE_NAMES[faster.mode]}. That leaves you ${left}.`
          : `The travel leaves you ${left}. Plan ${countText(place.minDays, 'day')} or more there.`}
      </Txt>
      <View style={styles.choices}>
        {faster && (
          <Button
            label={`Go by ${MODE_NAMES[faster.mode]}, ${formatRupees(faster.cost)}`}
            onPress={() => props.onChangeWay(faster.mode)}
          />
        )}
        {canAddDays && withDays && (
          <Button
            quiet={faster !== null}
            label={`Add ${countText(extraDays, 'day')}, ${formatRupees(withDays.cost)}`}
            onPress={props.onAddDays}
          />
        )}
      </View>
    </Animated.View>
  );
}

function EntryRule({ rule, source }: { rule: string; source: string }) {
  return (
    <View>
      <Txt>{rule}</Txt>
      <Tap
        accessibilityRole="link"
        onPress={() => Linking.openURL(source)}
        hitSlop={{ top: 14, bottom: 14, right: 14 }}
        style={styles.source}
      >
        <Txt size="small" weight="medium" tone="green">
          See where this rule is from
        </Txt>
      </Tap>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt accessibilityRole="header" weight="semibold">
        {title}
      </Txt>
      {children}
    </View>
  );
}

function costLines({ costs, nightsThere, daysThere, place }: BudgetTrip, days: number) {
  return [
    { name: 'Travel', detail: 'there and back', amount: costs.travel },
    { name: 'Hotel', detail: countText(nightsThere, 'night'), amount: costs.stay },
    { name: 'Food', detail: countText(days, 'day'), amount: costs.food },
    {
      name: 'Getting around',
      detail: countText(Math.max(0, Math.ceil(daysThere)), 'day'),
      amount: costs.localTravel,
    },
    ...(place.entry
      ? [
          {
            name: 'Visa and fees',
            detail: costs.entry > 0 ? 'once' : 'free',
            amount: costs.entry,
          },
        ]
      : []),
  ];
}

const styles = StyleSheet.create({
  sentence: { marginTop: 8 },
  start: { marginTop: 8 },
  total: { marginTop: 24, gap: 2 },
  cost: { fontSize: 48, lineHeight: 56, letterSpacing: -1.5 },
  section: { marginTop: 32, gap: 12 },
  way: {
    minHeight: 64,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  wayTexts: { flex: 1 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.75,
    borderColor: color.soft,
  },
  dotOn: { borderColor: color.ink, backgroundColor: color.yellow },
  line: { gap: 4 },
  problem: { marginTop: 28, gap: 8 },
  choices: { marginTop: 8, gap: 10 },
  added: { marginTop: 24 },
  undo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  sum: {
    marginTop: 4,
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  tabular: { fontVariant: ['tabular-nums'] },
  source: { alignSelf: 'flex-start' },
});

const linkStyle = [
  textStyle({ weight: 'medium', tone: 'green' }),
  { marginTop: 20, paddingVertical: 12 },
];
