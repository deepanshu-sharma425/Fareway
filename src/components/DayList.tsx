import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { DayPlan, PlannedDay, Slot, SlotTime } from '@/engine/dayPlan';
import type { BudgetTrip } from '@/engine/budget';
import type { Visit } from '@/engine/types';
import { t } from '@/i18n';
import { addDays, dayText, holidaysIn, hourText, WEEKDAYS, weekdayOf } from '@/lib/dates';
import type { Day } from '@/lib/dates';
import { rangeText } from '@/lib/trip';
import { color, ease, looks } from '@/theme';

import { Icon, modeIcon } from './Icon';
import type { IconName } from './Icon';
import { Tap } from './Tap';
import { Txt } from './Txt';

const SLOT_NAMES: Record<SlotTime, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  day: 'All day',
  evening: 'Evening',
};

const SLOT_ICONS: Record<SlotTime, IconName> = {
  morning: 'sunrise',
  afternoon: 'sun',
  day: 'sun',
  evening: 'moon',
};

/** So many days show at once. The rest comes after a tap. */
const SHOWN = 3;

const isFree = ({ slots, ...day }: PlannedDay) =>
  slots.length > 0 &&
  slots.every(({ visit }) => visit === null) &&
  [day.leavesAt, day.arrivesAt, day.leavesBackAt, day.homeAt].every((at) => at === undefined);

interface Group {
  days: PlannedDay[];
}

/** Free days in a row become one line. */
function groupDays(days: readonly PlannedDay[]): Group[] {
  const groups: Group[] = [];
  for (const day of days) {
    const last = groups.at(-1);
    if (last && isFree(day) && isFree(last.days[0])) last.days.push(day);
    else groups.push({ days: [day] });
  }
  return groups;
}

function slotText({ visit }: Slot): string {
  if (visit === null) return t('Free time');
  if (visit === 'rest') return t('Rest. Your body needs a day to get used to the height.');
  return t(visit.what);
}

/** "Closed on Mondays". Nothing when it is open on most days only. */
export const closedText = ({ closed }: Visit) =>
  closed && closed.length <= 2
    ? t('closed on {days}', {
        days: closed.map((day) => t(`${WEEKDAYS[day]}s`)).join(` ${t('and')} `),
      })
    : '';

interface Props {
  plan: DayPlan;
  trip: BudgetTrip;
  /** Where the trip starts. */
  from: string;
  start: Day | null;
}

/** What to do on each day, with rough times for the way there and back. */
export function DayList({ plan, trip, from, start }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const groups = groupDays(plan.days);
  const shown = isOpen || groups.length <= SHOWN + 1 ? groups : groups.slice(0, SHOWN);

  return (
    <View>
      {shown.map(({ days }, index) => (
        <Animated.View
          key={days[0].number}
          entering={
            index >= SHOWN
              ? FadeInDown.duration(360)
                  .delay(Math.min(index - SHOWN, 6) * 40)
                  .easing(ease)
              : undefined
          }
          style={styles.day}
        >
          <View style={styles.rail}>
            <View style={styles.number}>
              {days[0].number === 0 ? (
                <Icon name="moon" size={17} tint={color.white} />
              ) : (
                <Txt size="small" weight="bold" allowFontScaling={false} style={styles.onNumber}>
                  {numberOf(days)}
                </Txt>
              )}
            </View>
            {index < shown.length - 1 && <View style={styles.road} />}
          </View>
          <View style={styles.inside}>
            <Title days={days} start={start} />
            {rowsOf(days[0], trip, from).map(({ icon, time, text, detail }) => (
              <View key={time + text} style={styles.row}>
                <View style={styles.icon}>
                  <Icon name={icon} size={19} tint={looks.paper.soft} />
                </View>
                <View style={styles.text}>
                  <Txt size="small" tone="soft">
                    {time}
                  </Txt>
                  <Txt>{text}</Txt>
                  {detail !== '' && (
                    <Txt size="small" tone="soft">
                      {detail}
                    </Txt>
                  )}
                </View>
              </View>
            ))}
          </View>
        </Animated.View>
      ))}
      {shown.length < groups.length && (
        <Tap onPress={() => setIsOpen(true)} style={styles.more}>
          <Txt weight="semibold" tone="accent">
            {t('Show all {count} days', { count: plan.days.at(-1)!.number })}
          </Txt>
        </Tap>
      )}
    </View>
  );
}

/** The number in the circle. */
function numberOf(days: readonly PlannedDay[]): string {
  const [first, last] = [days[0].number, days[days.length - 1].number];
  return first === last ? String(first) : `${first}–${last}`;
}

function Title({ days, start }: { days: readonly PlannedDay[]; start: Day | null }) {
  const [first, last] = [days[0], days[days.length - 1]];
  const name =
    first.number === 0
      ? t('The evening before')
      : days.length > 1
        ? t('Days {first} to {last}', { first: first.number, last: last.number })
        : t('Day {number}', { number: first.number });
  const dateFor = ({ number }: PlannedDay) => addDays(start!, number - 1);
  const holidays = start ? holidaysIn(dateFor(first), dateFor(last)) : [];
  const date = !start
    ? ''
    : days.length > 1
      ? rangeText(dayText(dateFor(first)), dayText(dateFor(last)))
      : `${t(WEEKDAYS[weekdayOf(dateFor(first))])} ${dayText(dateFor(first))}`;
  return (
    <View style={styles.title}>
      <Txt weight="bold">{name}</Txt>
      <Txt size="small" tone="soft" style={styles.date}>
        {[date, ...holidays.map((holiday) => t(holiday.name))].filter(Boolean).join(', ')}
      </Txt>
    </View>
  );
}

/** Everything of one day in the order in which it happens. */
function rowsOf(day: PlannedDay, trip: BudgetTrip, from: string) {
  const wayIcon = modeIcon(trip.mode);
  const at = (hour: number | undefined, icon: IconName, text: string) =>
    hour === undefined
      ? []
      : [{ icon, time: t('about {time}', { time: hourText(hour) }), text, detail: '' }];
  const place = t(trip.place.name);
  const rows = [
    ...at(day.leavesAt, wayIcon, t('Leave {place}', { place: from })),
    ...at(day.arrivesAt, 'pin', t('Arrive in {place}', { place })),
    ...day.slots.map((slot) => ({
      icon: SLOT_ICONS[slot.when],
      time: t(SLOT_NAMES[slot.when]),
      text: slotText(slot),
      detail: slot.visit && slot.visit !== 'rest' ? closedText(slot.visit) : '',
    })),
    ...at(day.leavesBackAt, wayIcon, t('Start back')),
    ...at(day.homeAt, 'home', t('Home')),
  ];
  // Only a long train or bus ride leaves a day without anything else.
  return rows.length > 0
    ? rows
    : [{ icon: wayIcon, time: t('All day'), text: t('On the way'), detail: '' }];
}

const NUMBER = 34;

const styles = StyleSheet.create({
  day: { flexDirection: 'row', gap: 14 },
  rail: { width: NUMBER, alignItems: 'center' },
  number: {
    minWidth: NUMBER,
    height: NUMBER,
    paddingHorizontal: 5,
    borderRadius: NUMBER / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.green,
  },
  onNumber: { color: color.white, fontVariant: ['tabular-nums'] },
  // It leads from one day to the next.
  road: { flex: 1, width: 2, backgroundColor: looks.paper.line },
  inside: { flex: 1, paddingBottom: 26, gap: 12 },
  title: {
    minHeight: NUMBER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  date: { flexShrink: 1, textAlign: 'right' },
  row: { flexDirection: 'row', gap: 12 },
  icon: { width: 20, paddingTop: 2, alignItems: 'center' },
  text: { flex: 1 },
  more: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
});
