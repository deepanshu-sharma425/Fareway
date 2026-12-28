import { useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { BookingRow } from '@/components/BookingRow';
import { Button } from '@/components/Button';
import { Calendar } from '@/components/Calendar';
import { CostLines } from '@/components/CostLines';
import { Count } from '@/components/Count';
import { DayList } from '@/components/DayList';
import { EstimateNote } from '@/components/EstimateNote';
import { Icon, modeIcon } from '@/components/Icon';
import { Months } from '@/components/Months';
import { Columns, Page } from '@/components/Page';
import { PhotoCredits } from '@/components/PhotoCredits';
import { ChosenDot } from '@/components/Options';
import { Blank, BlankWord, Sentence } from '@/components/Sentence';
import { Reasons } from '@/components/Reasons';
import { Sheet } from '@/components/Sheet';
import { Sights } from '@/components/Sights';
import { Tabs } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { TextLink } from '@/components/TextLink';
import { RouteLine } from '@/components/Track';
import { MonthBlank } from '@/components/TripBlanks';
import { tight, Txt } from '@/components/Txt';
import { getNetwork } from '@/data/network';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import { VISITS } from '@/data/visits';
import { findTimeProblem, hotelPerNight, isInSeason } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { CROWD_NAMES, crowdIn, quieterMonth } from '@/engine/crowds';
import { makeDayPlan, timesOf } from '@/engine/dayPlan';
import { ALTITUDE_NOTE, formatRupees, hasAltitudeRisk } from '@/engine/prosCons';
import { getCautions, getReasons, isSnowTrip } from '@/engine/reasons';
import { findPlace } from '@/engine/searchTrip';
import type { HotelKind, Leg, Mode, Month, Place } from '@/engine/types';
import { hasSnow, weatherIn, weatherText } from '@/engine/weather';
import { t } from '@/i18n';
import { hotelLink, ticketLink } from '@/lib/booking';
import {
  addDays,
  dayText,
  holidaysIn,
  legDays,
  longDayText,
  monthOf,
  weekdayOf,
} from '@/lib/dates';
import type { Day, LegDays } from '@/lib/dates';
import { useFare } from '@/lib/fare';
import { matchFor, planFor, readWishes } from '@/lib/matches';
import { DAYS, HOTELS, hotelText, readPlan, withValue } from '@/lib/plan';
import {
  countText,
  daysText,
  hoursText,
  labelText,
  MODE_NAMES,
  MONTH_NAMES,
  monthsText,
  peopleText,
  rangeText,
  readTrip,
} from '@/lib/trip';
import { ease, looks, WIDE } from '@/theme';

const MAX_DAYS = 45;

export default function TripCosts() {
  const params = useLocalSearchParams();
  const isWide = useWindowDimensions().width >= WIDE;
  const [answers] = useState(() => readPlan(params));
  const network = getNetwork(answers.from);
  const place = findPlace(network, readTrip(params).to);
  const [month, setMonth] = useState(answers.month);
  /** The days that the person chose, and the ones that they added for a slower way. */
  const [days, setDays] = useState(answers.days);
  const [extraDays, setExtraDays] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);

  const [hotel, setHotel] = useState(answers.hotel);
  /** The first day of the trip. null until the person picks one. */
  const [start, setStart] = useState<Day | null>(null);
  const [isPickingDay, setIsPickingDay] = useState(false);

  const { from, budget, travellers } = answers;
  const plan = { ...answers, month, hotel, days: days + extraDays };
  const chosen = planFor({ ...plan, days }, place);
  const current = planFor(plan, place);

  const changeMonth = (value: Month) => {
    setMonth(value);
    setExtraDays(0);
    if (start && monthOf(start) !== value) setStart(null);
  };
  const photo = PLACE_PHOTOS[place.id];
  const monthName = t(MONTH_NAMES[month - 1]);
  const sights = SIGHTS[place.id];

  const head = (
    <>
      <Sentence
        text={t('{place} for {days} in {month}', { place: t(place.name) })}
        blanks={{
          days: (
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
          ),
          month: <MonthBlank selected={month} onSelect={changeMonth} />,
        }}
      />
      <Sentence
        size="title"
        text="Starting {day}"
        blanks={{
          day: (
            <BlankWord
              size="title"
              title="Which day do you start?"
              text={start ? longDayText(start) : 'on any day'}
              onPress={() => setIsPickingDay(true)}
            />
          ),
        }}
      />
      <Sheet
        open={isPickingDay}
        title="Which day do you start?"
        onClose={() => setIsPickingDay(false)}
      >
        <Calendar
          selected={start}
          month={month}
          onSelect={(day) => {
            setMonth(monthOf(day));
            if (monthOf(day) !== month) setExtraDays(0);
            setStart(day);
            setIsPickingDay(false);
          }}
        />
      </Sheet>
      <Txt tone="soft">
        {t('From {place}, {people}', {
          place: t(findPlace(network, from).name),
          people: peopleText(travellers),
        })}
      </Txt>
    </>
  );

  if (!chosen || !current) {
    return (
      <Page photo={photo} head={head}>
        <Txt size="title">
          {t('No route to {place} is open in {month}. Try another month.', {
            place: t(place.name),
            month: monthName,
          })}
        </Txt>
      </Page>
    );
  }

  const trip = current.ways.find((way) => way.mode === mode) ?? current.best;
  const problem = findTimeProblem(trip, current, chosen.best.daysThere);
  const wishes = readWishes(plan);
  const reasons = getReasons(matchFor(plan, trip), wishes, month, monthName);
  const cautions = getCautions(trip, month);
  const weather = weatherIn(place, month);
  const dayPlan = makeDayPlan({
    trip,
    visits: VISITS[place.id] ?? [],
    days: plan.days,
    month,
    likes: wishes.interests,
    company: plan.company,
    startsOn: start ? weekdayOf(start) : null,
  });

  const total = <Total trip={trip} budget={budget} travellers={travellers} />;

  const travel = (
    <>
      <Section title="How to get there">
        <View accessibilityRole="radiogroup" accessibilityLabel={t('How to get there')}>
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
              .map(({ connection, to }) =>
                t('{way} to {place}', { way: labelText(connection.label), place: t(to.name) }),
              )
              .join(t(', then '))}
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
            planFor({ ...plan, days: plan.days + problem.extraDays }, place)?.ways.find(
              (way) => way.mode === trip.mode,
            ) ?? null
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
            {t('{more} added. You have {days} in {place}.', {
              more: countText(extraDays, 'day'),
              days: daysText(trip.daysThere),
              place: t(place.name),
            })}
          </Txt>
          <Tap onPress={() => setExtraDays(0)} style={styles.undo}>
            <Txt weight="semibold" tone="accent">
              {t('Go back to {days}', { days: countText(days, 'day') })}
            </Txt>
          </Tap>
        </Animated.View>
      )}
    </>
  );

  const why = (
    <Section title="Why it fits you">
      <Reasons reasons={reasons} />
    </Section>
  );

  const daily = trip.daysThere > 0 && (
    <Section title="Your days">
      <DayList
        key={`${trip.mode} ${plan.days}`}
        plan={dayPlan}
        trip={trip}
        from={t(findPlace(network, from).name)}
        start={start}
      />
      {dayPlan.missed.map((visit) => (
        <Txt key={visit.what} size="small" tone="soft">
          {t('Not in the plan, because it is closed when you could go: {sight}.', {
            sight: t(visit.what),
          })}
        </Txt>
      ))}
      <HolidayNote start={start} days={plan.days} />
      <Txt size="small" tone="soft">
        Times are rough, and opening days change. Check before you go.
      </Txt>
    </Section>
  );

  const stay = start ? stayFor(trip, plan.days, start, travellers) : null;
  const costs = (
    <>
      <Section title="Cost for each person">
        <Tabs
          tabs={HOTELS.map(({ value, name }) => ({
            value,
            name,
            detail: t('{price} a night', {
              price: formatRupees(hotelPerNight(place, value, travellers)),
            }),
          }))}
          selected={hotel}
          onSelect={setHotel}
        />
        <CostLines lines={costLines(trip, plan.days, hotel)} />
        <View style={styles.sum}>
          <Txt weight="bold">Total</Txt>
          <Count value={trip.cost} format={formatRupees} weight="bold" style={styles.tabular} />
        </View>
        <Txt size="small" tone="soft">
          Hotel, food and getting around are our estimates. Check prices before you book.
        </Txt>
        <EstimateNote legs={[...trip.there.legs, ...trip.back.legs]} />
      </Section>

      <Section title="Book it">
        <View>
          {trip.there.legs.map((leg) => {
            const on = start ? legDays(trip, plan.days, start, leg) : null;
            const link = ticketLink(leg, on);
            if (!link) return null;
            return (
              <Fragment key={leg.connection.id}>
                <BookingRow
                  icon={modeIcon(leg.connection.mode)}
                  text={wayName(leg)}
                  detail={on ? t('{leaves}, back {back}', dayTexts(on.leaves, on.back)) : undefined}
                  link={link}
                />
                {leg.connection.mode === 'flight' && on && <FareRow leg={leg} on={on} />}
              </Fragment>
            );
          })}
          <BookingRow
            icon="hotel"
            text={t('Hotels in {place}', { place: t(place.name) })}
            detail={stay ? rangeText(dayText(stay.checkIn), dayText(stay.checkOut)) : undefined}
            link={hotelLink(place, stay)}
          />
        </View>
        <Txt size="small" tone="soft">
          {start
            ? 'Fareway sells nothing. These sites have the real prices for your dates.'
            : 'Fareway sells nothing. Pick the day you start at the top, and these pages open with your dates.'}
        </Txt>
      </Section>
    </>
  );

  const about = (
    <>
      <Section title="Things to see">
        <Txt>{place.about}</Txt>
        <Sights sights={sights} />
      </Section>

      <Section title="Best time to go">
        <Months
          best={place.bestMonths}
          crowds={place.crowds}
          selected={month}
          onSelect={changeMonth}
        />
        {weather && (
          <Txt>
            {t('{month}: {weather}.', {
              month: monthName,
              weather: weatherText(weather, hasSnow(place, month)),
            })}
          </Txt>
        )}
        <Txt>
          {t(
            isInSeason(place, month)
              ? '{month} is a good month for {place}.'
              : isSnowTrip(place, wishes, month)
                ? '{month} is a month for snow. For everything else: {months}.'
                : '{month} is not the best month. Better: {months}.',
            { month: monthName, place: t(place.name), months: monthsText(place.bestMonths) },
          )}
        </Txt>
        <CrowdNote place={place} month={month} />
      </Section>

      {(hasAltitudeRisk(trip.there) || place.entry || cautions.length > 0) && (
        <Section title="Good to know">
          {cautions.map((text) => (
            <Txt key={text}>{text}</Txt>
          ))}
          {hasAltitudeRisk(trip.there) && (
            <Txt>
              {t(ALTITUDE_NOTE.text)}. <Txt tone="soft">{ALTITUDE_NOTE.detail}</Txt>
            </Txt>
          )}
          {place.entry && <EntryRule rule={place.entry.rule} source={place.entry.source} />}
        </Section>
      )}

      <TextLink
        href={{ pathname: '/routes', params: { from, to: place.id, month, travellers } }}
        style={styles.compare}
      >
        {t('Compare all routes to {place}', { place: t(place.name) })}
      </TextLink>
      <PhotoCredits photos={[photo, ...sights.map((sight) => sight.photo)]} />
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
          <View style={styles.first}>{why}</View>
          {travel}
          {daily}
          {about}
        </Columns>
      ) : (
        <>
          {total}
          {why}
          {travel}
          {daily}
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
      <Count value={cost} format={formatRupees} weight="bold" style={styles.cost} />
      <Txt tone={moneyLeft >= 0 ? 'accent' : 'red'}>
        {moneyLeft >= 0
          ? t('{left} left from {budget} each', {
              left: formatRupees(moneyLeft),
              budget: formatRupees(budget),
            })
          : t('{more} over your budget of {budget} each', {
              more: formatRupees(-moneyLeft),
              budget: formatRupees(budget),
            })}
      </Txt>
      {travellers > 1 && (
        <Txt tone="soft">
          {t('Per person. {price} for {people}', {
            price: formatRupees(cost * travellers),
            people: peopleText(travellers),
          })}
        </Txt>
      )}
    </View>
  );
}

function WayRow(props: { way: BudgetTrip; isSelected: boolean; onSelect: () => void }) {
  const { way, isSelected, onSelect } = props;
  const name = t(MODE_NAMES[way.mode]);
  return (
    <Tap accessibilityRole="radio" aria-checked={isSelected} onPress={onSelect} style={styles.way}>
      <Icon name={modeIcon(way.mode)} tint={isSelected ? looks.paper.ink : looks.paper.soft} />
      <View style={styles.wayTexts}>
        <Txt weight={isSelected ? 'bold' : 'regular'}>{name[0].toUpperCase() + name.slice(1)}</Txt>
        <Txt size="small" tone="soft">
          {t('{hours} each way, {days} there', {
            hours: hoursText(way.there.totals.hours),
            days: daysText(way.daysThere),
          })}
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
  const { daysThere } = trip;
  const place = t(trip.place.name);
  const way = t(MODE_NAMES[trip.mode]);
  const left =
    daysThere <= 0
      ? t('no time in {place}', { place })
      : t('only {days} in {place}', { days: daysText(daysThere), place });

  return (
    <Animated.View
      key={trip.mode}
      entering={FadeInDown.duration(420).easing(ease)}
      layout={LinearTransition.duration(300).easing(ease)}
      accessibilityLiveRegion="polite"
      style={styles.problem}
    >
      <Txt size="title" weight="bold">
        {faster
          ? t('This takes {hours} longer', { hours: hoursText(extraHours) })
          : 'This needs more days'}
      </Txt>
      <Txt>
        {faster
          ? t('There and back by {way} instead of by {other}. That leaves you {left}.', {
              way,
              other: t(MODE_NAMES[faster.mode]),
              left,
            })
          : t('The travel leaves you {left}. Plan {days} or more there.', {
              left,
              days: countText(trip.place.minDays, 'day'),
            })}
      </Txt>
      <View style={styles.choices}>
        {faster && (
          <Button
            label={t('Go by {way}, {price}', {
              way: t(MODE_NAMES[faster.mode]),
              price: formatRupees(faster.cost),
            })}
            onPress={() => props.onChangeWay(faster.mode)}
          />
        )}
        {canAddDays && withDays && (
          <Button
            quiet={faster !== null}
            label={t('Add {days}, {price}', {
              days: countText(extraDays, 'day'),
              price: formatRupees(withDays.cost),
            })}
            onPress={props.onAddDays}
          />
        )}
      </View>
    </Animated.View>
  );
}

const wayName = ({ from, to }: Leg) => rangeText(t(from.name), t(to.name));

const dayTexts = (leaves: Day, back: Day) => ({ leaves: dayText(leaves), back: dayText(back) });

/** The nights in the hotel. null when there is none. */
function stayFor(trip: BudgetTrip, days: number, start: Day, travellers: number) {
  const { arrives, leavesBack } = timesOf(trip, days);
  const [checkIn, checkOut] = [arrives, leavesBack].map((at) =>
    addDays(start, Math.floor(at / 24)),
  );
  return checkOut > checkIn ? { checkIn, checkOut, travellers } : null;
}

/** A price that someone found lately. Most of the time there is none, and then nothing shows. */
function FareRow({ leg, on }: { leg: Leg; on: LegDays }) {
  const fare = useFare(leg.from.id, leg.to.id, on);
  if (!fare) return null;
  return (
    <Animated.View entering={FadeInDown.duration(360).easing(ease)}>
      <BookingRow
        icon="flight"
        text={t('{price} there and back, found lately', { price: formatRupees(fare.rupees) })}
        detail={
          fare.isOtherDay
            ? t('For {leaves}, back {back}. It can be gone.', dayTexts(fare.leaves, fare.back))
            : t('For your dates and one person. It can be gone.')
        }
        link={{ site: 'Aviasales', url: fare.url }}
      />
    </Animated.View>
  );
}

function HolidayNote({ start, days }: { start: Day | null; days: number }) {
  const [holiday] = start ? holidaysIn(start, addDays(start, days - 1)) : [];
  if (!holiday) return null;
  return (
    <Txt>
      {t('{holiday} is on {day}. Many people travel then, so book trains and hotels early.', {
        holiday: t(holiday.name),
        day: dayText(holiday.date),
      })}
    </Txt>
  );
}

function CrowdNote({ place, month }: { place: Place; month: Month }) {
  const crowd = crowdIn(place, month);
  if (!crowd) return null;
  const quieter = crowd >= 3 ? quieterMonth(place, month) : null;
  const values = { month: t(MONTH_NAMES[month - 1]), crowd: t(CROWD_NAMES[crowd]) };
  return (
    <View>
      <Txt>
        {quieter
          ? t('{month} is {crowd}. {other} is just as good, with fewer people.', {
              ...values,
              other: t(MONTH_NAMES[quieter - 1]),
            })
          : t('{month} is {crowd}.', values)}
      </Txt>
      <Txt size="small" tone="soft">
        The bars show how full it gets each month. They are our own estimate.
      </Txt>
    </View>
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

function costLines(trip: BudgetTrip, days: number, hotel: HotelKind) {
  const { costs, nightsThere, daysThere, place } = trip;
  return [
    { name: 'Travel', detail: 'there and back', amount: costs.travel },
    {
      name: 'Hotel',
      detail: `${countText(nightsThere, 'night')}, ${hotelText(hotel)}`,
      amount: costs.stay,
    },
    { name: 'Food', detail: countText(days, 'day'), amount: costs.food },
    {
      name: 'Getting around',
      detail: countText(Math.max(0, Math.ceil(daysThere)), 'day'),
      amount: costs.localTravel,
    },
    ...(place.once ? [{ name: place.once.what, detail: 'once', amount: costs.once }] : []),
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
  cost: { ...tight(52, 58), letterSpacing: -1.6 },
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
