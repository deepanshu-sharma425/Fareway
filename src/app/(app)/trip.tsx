import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { BookingRow } from '@/components/BookingRow';
import { Button } from '@/components/Button';
import { CostLines } from '@/components/CostLines';
import { EstimateNote } from '@/components/EstimateNote';
import { Icon, modeIcon } from '@/components/Icon';
import { Months } from '@/components/Months';
import { Columns, Page } from '@/components/Page';
import { PhotoCredits } from '@/components/PhotoCredits';
import { moneyText } from '@/components/PlaceCard';
import { ChosenDot } from '@/components/Options';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { Sights } from '@/components/Sights';
import { Tap } from '@/components/Tap';
import { TextLink } from '@/components/TextLink';
import { RouteLine } from '@/components/Track';
import { MonthBlank } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { getNetwork } from '@/data/network';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import { findTimeProblem, isInSeason, planPlace } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { ALTITUDE_NOTE, formatRupees, hasAltitudeRisk } from '@/engine/prosCons';
import { findPlace } from '@/engine/searchTrip';
import type { Mode, Month } from '@/engine/types';
import { hotelLink, ticketLink } from '@/lib/booking';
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
import { ease, looks, WIDE } from '@/theme';

const MAX_DAYS = 45;

export default function TripCosts() {
  const params = useLocalSearchParams();
  const isWide = useWindowDimensions().width >= WIDE;
  const [plan] = useState(() => readPlan(params));
  const network = getNetwork(plan.from);
  const place = findPlace(network, readTrip(params).to);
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
  }, [network, from, budget, travellers, month, days, extraDays, place]);

  const changeMonth = (value: Month) => {
    setMonth(value);
    setExtraDays(0);
  };
  const photo = PLACE_PHOTOS[place.id];

  const head = (
    <>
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
        <MonthBlank selected={month} onSelect={changeMonth} />
      </Sentence>
      <Txt tone="soft">
        From {findPlace(network, from).name}, {peopleText(travellers)}
      </Txt>
    </>
  );

  if (!chosen || !current) {
    return (
      <Page photo={photo} head={head}>
        <Txt size="title">
          No route to {place.name} is open in {MONTH_NAMES[month - 1]}. Try another month.
        </Txt>
      </Page>
    );
  }

  const trip = current.ways.find((way) => way.mode === mode) ?? current.best;
  const problem = findTimeProblem(trip, current, chosen.best.daysThere);

  const total = <Total trip={trip} budget={budget} travellers={travellers} />;

  const travel = (
    <>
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
            <Txt weight="semibold" tone="accent">
              Go back to {countText(days, 'day')}
            </Txt>
          </Tap>
        </Animated.View>
      )}
    </>
  );

  const costs = (
    <>
      <Section title="Cost for each person">
        <CostLines lines={costLines(trip, days + extraDays)} />
        <View style={styles.sum}>
          <Txt weight="bold">Total</Txt>
          <Txt weight="bold" style={styles.tabular}>
            {formatRupees(trip.cost)}
          </Txt>
        </View>
        <Txt size="small" tone="soft">
          Our estimate for simple hotels and food. Check prices before you book.
        </Txt>
        <EstimateNote from={from} />
      </Section>

      <Section title="Book it">
        <View>
          {trip.there.legs.map((leg) => {
            const link = ticketLink(leg);
            if (!link) return null;
            return (
              <BookingRow
                key={leg.connection.id}
                icon={modeIcon(leg.connection.mode)}
                text={`${leg.from.name} to ${leg.to.name}`}
                link={link}
              />
            );
          })}
          <BookingRow icon="hotel" text={`Hotels in ${place.name}`} link={hotelLink(place)} />
        </View>
        <Txt size="small" tone="soft">
          Fareway sells nothing. These sites have the real prices for your dates.
        </Txt>
      </Section>
    </>
  );

  const about = (
    <>
      <Section title="Things to see">
        <Txt>{place.about}</Txt>
        <Sights sights={SIGHTS[place.id]} />
      </Section>

      <Section title="Best time to go">
        <Months best={place.bestMonths} selected={month} onSelect={changeMonth} />
        <Txt>
          {isInSeason(place, month)
            ? `${MONTH_NAMES[month - 1]} is a good month for ${place.name}.`
            : `${MONTH_NAMES[month - 1]} is not the best month. Better: ${monthsText(place.bestMonths)}.`}
        </Txt>
      </Section>

      {(hasAltitudeRisk(trip.there) || place.entry) && (
        <Section title="Good to know">
          {hasAltitudeRisk(trip.there) && (
            <Txt>
              {ALTITUDE_NOTE.text}. <Txt tone="soft">{ALTITUDE_NOTE.detail}</Txt>
            </Txt>
          )}
          {place.entry && <EntryRule rule={place.entry.rule} source={place.entry.source} />}
        </Section>
      )}

      <TextLink
        href={{ pathname: '/routes', params: { from, to: place.id, month, travellers } }}
        style={styles.compare}
      >
        Compare all routes to {place.name}
      </TextLink>
      <PhotoCredits photos={[photo, ...SIGHTS[place.id].map((sight) => sight.photo)]} />
    </>
  );

  return (
    <Page photo={photo} head={head}>
      {isWide ? (
        <Columns
          side={
            <>
              {total}
              {costs}
            </>
          }
        >
          <View style={styles.first}>{travel}</View>
          {about}
        </Columns>
      ) : (
        <>
          {total}
          {travel}
          {costs}
          {about}
        </>
      )}
    </Page>
  );
}

function Total(props: { trip: BudgetTrip; budget: number; travellers: number }) {
  const { trip, budget, travellers } = props;
  const { cost, moneyLeft } = trip;
  return (
    <View accessibilityLiveRegion="polite" style={styles.total}>
      <Txt weight="bold" style={styles.cost}>
        {formatRupees(cost)}
      </Txt>
      <Txt tone={moneyLeft >= 0 ? 'accent' : 'red'}>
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
      <Icon name={modeIcon(way.mode)} tint={isSelected ? looks.paper.ink : looks.paper.soft} />
      <View style={styles.wayTexts}>
        <Txt weight={isSelected ? 'bold' : 'regular'}>{name[0].toUpperCase() + name.slice(1)}</Txt>
        <Txt size="small" tone="soft">
          {hoursText(way.there.totals.hours)} each way, {daysText(way.daysThere)} there
        </Txt>
      </View>
      <Txt tone={way.overBudget ? 'red' : 'ink'} style={styles.tabular}>
        {formatRupees(way.cost)}
      </Txt>
      <View style={styles.chosen}>{isSelected && <ChosenDot />}</View>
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
      <Txt size="title" weight="bold">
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
        <Txt size="small" weight="semibold" tone="accent">
          See where this rule is from
        </Txt>
      </Tap>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt accessibilityRole="header" size="title" weight="bold">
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
  first: { marginTop: -32 },
  total: { gap: 2 },
  cost: { fontSize: 52, lineHeight: 58, letterSpacing: -1.6 },
  section: { marginTop: 40, gap: 12 },
  way: {
    minHeight: 64,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  wayTexts: { flex: 1 },
  chosen: { width: 9 },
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
    borderTopColor: looks.paper.line,
  },
  tabular: { fontVariant: ['tabular-nums'] },
  source: { alignSelf: 'flex-start' },
  compare: { marginTop: 20 },
});
