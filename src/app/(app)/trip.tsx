import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { BookingRow } from '@/components/BookingRow';
import { BudgetBar } from '@/components/BudgetBar';
import { Button } from '@/components/Button';
import { Calendar } from '@/components/Calendar';
import { Chip, Chips } from '@/components/Chip';
import { CostLines } from '@/components/CostLines';
import type { CostLine } from '@/components/CostLines';
import { Count } from '@/components/Count';
import { DayList } from '@/components/DayList';
import { weatherIcon } from '@/components/drawings';
import { EstimateNote } from '@/components/EstimateNote';
import { Facts } from '@/components/Facts';
import { Icon, modeIcon } from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { Months } from '@/components/Months';
import { Columns, Page, useScrollTo } from '@/components/Page';
import type { Target } from '@/components/Page';
import { PhotoCredits } from '@/components/PhotoCredits';
import { ChosenMark } from '@/components/Options';
import { DaysChip, MonthChip } from '@/components/PlanChips';
import { Reasons } from '@/components/Reasons';
import { Sheet } from '@/components/Sheet';
import { Sights } from '@/components/Sights';
import { Segments } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { Txt } from '@/components/Txt';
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
import { HOTELS, hotelText, readPlan } from '@/lib/plan';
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
import { ease, GUTTER, looks, radius, WIDE } from '@/theme';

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
  const booking = useRef<ComponentRef<typeof View>>(null);

  const { from, budget, travellers } = answers;
  const plan = { ...answers, month, hotel, days: days + extraDays };
  const chosen = planFor({ ...plan, days }, place);
  const current = planFor(plan, place);

  const changeMonth = (value: Month) => {
    setMonth(value);
    setExtraDays(0);
    if (start && monthOf(start) !== value) setStart(null);
  };
  const monthName = t(MONTH_NAMES[month - 1]);
  const sights = SIGHTS[place.id];
  const photos = [
    ...new Map(
      [PLACE_PHOTOS[place.id], ...sights.map((sight) => sight.photo)].map((photo) => [
        photo.page,
        photo,
      ]),
    ).values(),
  ];
  const page = {
    photos,
    title: t(place.name),
    subtitle: [
      place.state !== place.name && t(place.state),
      t('From {place}, {people}', {
        place: t(findPlace(network, from).name),
        people: peopleText(travellers),
      }),
    ]
      .filter(Boolean)
      .join(' · '),
  };

  const head = (
    <>
      <Chips>
        <DaysChip
          selected={days + extraDays}
          onSelect={(value) => {
            setDays(value);
            setExtraDays(0);
          }}
        />
        <MonthChip selected={month} onSelect={changeMonth} />
        <Chip
          title="Which day do you start?"
          icon="flag"
          text={start ? t('Starts {day}', { day: longDayText(start) }) : 'Pick the start day'}
          onPress={() => setIsPickingDay(true)}
        />
      </Chips>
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
    </>
  );

  if (!chosen || !current) {
    return (
      <Page {...page} head={head}>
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

  const facts = (
    <Facts
      facts={[
        {
          icon: modeIcon(trip.mode),
          value: hoursText(trip.there.totals.hours),
          about: t('each way'),
        },
        { icon: 'pin', value: daysText(trip.daysThere), about: t('at the place') },
        ...(weather
          ? [
              {
                icon: weatherIcon(place, month),
                value: `${weather.high}°/${weather.low}°`,
                about: t('in {month}', { month: monthName }),
              },
            ]
          : []),
      ]}
    />
  );
  const total = (
    <BudgetBar
      hidePrice={!isWide}
      cost={trip.cost}
      budget={budget}
      note={
        travellers > 1
          ? t('{price} for {people}', {
              price: formatRupees(trip.cost * travellers),
              people: peopleText(travellers),
            })
          : undefined
      }
    />
  );

  const travel = (
    <>
      <Section title="How to get there">
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('How to get there')}
          style={styles.ways}
        >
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
        <Segments
          label={t('What kind of hotel?')}
          options={HOTELS.map(({ value, name }) => ({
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

      <Section title="Book it" target={booking}>
        <View style={styles.ways}>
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
            <Hint key={text} icon="info">
              <Txt>{text}</Txt>
            </Hint>
          ))}
          {hasAltitudeRisk(trip.there) && (
            <Hint icon="alert">
              <Txt>
                {t(ALTITUDE_NOTE.text)}. <Txt tone="soft">{ALTITUDE_NOTE.detail}</Txt>
              </Txt>
            </Hint>
          )}
          {place.entry && (
            <Hint icon="shield">
              <EntryRule rule={place.entry.rule} source={place.entry.source} />
            </Hint>
          )}
        </Section>
      )}

      <View style={styles.compare}>
        <Button
          quiet
          label={t('Compare all routes to {place}', { place: t(place.name) })}
          onPress={() =>
            router.push({ pathname: '/routes', params: { from, to: place.id, month, travellers } })
          }
        />
      </View>
      <PhotoCredits photos={photos} />
    </>
  );

  return (
    <Page {...page} head={head} foot={!isWide && <BookBar cost={trip.cost} target={booking} />}>
      {isWide ? (
        <Columns
          side={
            <>
              {total}
              {costs}
            </>
          }
        >
          {facts}
          {why}
          {travel}
          {daily}
          {about}
        </Columns>
      ) : (
        <>
          {facts}
          <View style={styles.total}>{total}</View>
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

/** The price and the way to the booking pages, always in reach of the thumb. */
function BookBar({ cost, target }: { cost: number; target: Target }) {
  const scrollTo = useScrollTo();
  return (
    <View style={styles.bookBar}>
      <View style={styles.bookPrice}>
        <Count
          value={cost}
          format={formatRupees}
          size="title"
          weight="bold"
          style={styles.tabular}
        />
        <Txt size="small" tone="soft">
          per person
        </Txt>
      </View>
      <View style={styles.bookButton}>
        <Button label="Book it" onPress={() => scrollTo(target)} />
      </View>
    </View>
  );
}

function WayRow(props: { way: BudgetTrip; isSelected: boolean; onSelect: () => void }) {
  const { way, isSelected, onSelect } = props;
  const name = t(MODE_NAMES[way.mode]);
  return (
    <Tap
      accessibilityRole="radio"
      aria-checked={isSelected}
      onPress={onSelect}
      style={[styles.way, isSelected && styles.wayChosen]}
    >
      <Icon name={modeIcon(way.mode)} size={24} tint={looks.paper.accent} />
      <View style={styles.wayTexts}>
        <View style={styles.wayTop}>
          <Txt weight="bold">{name[0].toUpperCase() + name.slice(1)}</Txt>
          <Txt weight="semibold" tone={way.overBudget ? 'red' : 'ink'} style={styles.tabular}>
            {formatRupees(way.cost)}
          </Txt>
        </View>
        <Txt size="small" tone="soft">
          {t('{hours} each way, {days} there', {
            hours: hoursText(way.there.totals.hours),
            days: daysText(way.daysThere),
          })}
        </Txt>
      </View>
      {isSelected && <ChosenMark />}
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

interface SectionProps {
  title: string;
  /** For a button that scrolls to this section. */
  target?: Target;
  children: ReactNode;
}

function Section({ title, target, children }: SectionProps) {
  return (
    // Android leaves out views that only group others, and those have no place to scroll to.
    <View ref={target} collapsable={false} style={styles.section}>
      <Txt accessibilityRole="header" size="title" weight="bold">
        {title}
      </Txt>
      {children}
    </View>
  );
}

function Hint({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={styles.hint}>
      <Icon name={icon} tint={looks.paper.accent} />
      <View style={styles.wayTexts}>{children}</View>
    </View>
  );
}

function costLines(trip: BudgetTrip, days: number, hotel: HotelKind): CostLine[] {
  const { costs, nightsThere, daysThere, place } = trip;
  return [
    {
      icon: modeIcon(trip.mode),
      name: 'Travel',
      detail: 'there and back',
      amount: costs.travel,
    },
    {
      icon: 'hotel',
      name: 'Hotel',
      detail: `${countText(nightsThere, 'night')}, ${hotelText(hotel)}`,
      amount: costs.stay,
    },
    { icon: 'food', name: 'Food', detail: countText(days, 'day'), amount: costs.food },
    {
      icon: 'car',
      name: 'Getting around',
      detail: countText(Math.max(0, Math.ceil(daysThere)), 'day'),
      amount: costs.localTravel,
    },
    ...(place.once
      ? [{ icon: 'ticket' as const, name: place.once.what, detail: 'once', amount: costs.once }]
      : []),
    ...(place.entry
      ? [
          {
            icon: 'shield' as const,
            name: 'Visa and fees',
            detail: costs.entry > 0 ? 'once' : 'free',
            amount: costs.entry,
          },
        ]
      : []),
  ];
}

const styles = StyleSheet.create({
  total: { marginTop: 24 },
  section: { marginTop: 44, gap: 14 },
  bookBar: {
    paddingHorizontal: GUTTER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  bookPrice: { flexShrink: 1 },
  bookButton: { width: '54%', maxWidth: 260 },
  ways: { gap: 10 },
  way: {
    minHeight: 68,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 2,
    borderColor: looks.paper.surface,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  wayChosen: { borderColor: looks.paper.accent, backgroundColor: looks.paper.chosen },
  wayTexts: { flex: 1 },
  wayTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  line: { gap: 6 },
  problem: {
    marginTop: 24,
    padding: 20,
    gap: 8,
    borderRadius: radius.photo,
    backgroundColor: '#FFF6DA',
  },
  choices: { marginTop: 10, gap: 10 },
  added: { marginTop: 24 },
  undo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  sum: {
    marginTop: 4,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: looks.paper.line,
  },
  tabular: { fontVariant: ['tabular-nums'] },
  hint: { flexDirection: 'row', gap: 14 },
  source: { alignSelf: 'flex-start' },
  compare: { marginTop: 32, marginBottom: 20, maxWidth: 560 },
});
