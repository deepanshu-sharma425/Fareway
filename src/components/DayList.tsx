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
import { ease, looks } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

const SLOT_NAMES: Record<SlotTime, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  day: 'All day',
  evening: 'Evening',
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
          <Title days={days} start={start} />
          {rowsOf(days[0], trip, from).map(({ time, text, detail }) => (
            <View key={time + text} style={styles.row}>
              <Txt size="small" tone="soft" style={styles.time}>
                {time}
              </Txt>
              <Txt style={styles.text}>
                {text}
                {detail !== '' && (
                  <Txt size="small" tone="soft">
                    {`  ${detail}`}
                  </Txt>
                )}
              </Txt>
            </View>
          ))}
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
  const at = (hour: number | undefined, text: string) =>
    hour === undefined
      ? []
      : [{ time: t('about {time}', { time: hourText(hour) }), text, detail: '' }];
  const place = t(trip.place.name);
  const rows = [
    ...at(day.leavesAt, t('Leave {place}', { place: from })),
    ...at(day.arrivesAt, t('Arrive in {place}', { place })),
    ...day.slots.map((slot) => ({
      time: t(SLOT_NAMES[slot.when]),
      text: slotText(slot),
      detail: slot.visit && slot.visit !== 'rest' ? closedText(slot.visit) : '',
    })),
    ...at(day.leavesBackAt, t('Start back')),
    ...at(day.homeAt, t('Home')),
  ];
  // Only a long train or bus ride leaves a day without anything else.
  return rows.length > 0 ? rows : [{ time: t('All day'), text: t('On the way'), detail: '' }];
}

const styles = StyleSheet.create({
  day: {
    paddingVertical: 14,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  title: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  date: { flexShrink: 1, textAlign: 'right' },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  time: { width: 88 },
  text: { flex: 1 },
  more: { minHeight: 52, justifyContent: 'center', alignSelf: 'flex-start' },
});
