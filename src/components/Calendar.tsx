import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Month } from '@/engine/types';
import { t } from '@/i18n';
import {
  addDays,
  dateOf,
  dayText,
  daysOf,
  holidaysIn,
  longDayText,
  monthOf,
  moveMonth,
  nextFirst,
  today,
  WEEKDAYS,
  weekdayOf,
} from '@/lib/dates';
import type { Day } from '@/lib/dates';
import { MONTH_NAMES } from '@/lib/trip';
import { color, looks } from '@/theme';

import { Arrow } from './Arrow';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  selected: Day | null;
  /** Where it opens when no day is chosen yet. */
  month: Month;
  onSelect: (day: Day) => void;
}

/** The next twelve months. A yellow dot is a holiday, when many people travel. */
export function Calendar({ selected, month, onSelect }: Props) {
  const now = today();
  const [first, setFirst] = useState(() =>
    selected ? `${selected.slice(0, 7)}-01` : nextFirst(month, now),
  );
  const start = `${now.slice(0, 7)}-01`;
  const days = daysOf(first);
  const holidays = holidaysIn(first, days[days.length - 1]);
  // The week starts on Monday, so Sunday is the last one.
  const empty = (weekdayOf(first) + 6) % 7;

  const move = (to: 'left' | 'right') => {
    const next = moveMonth(first, to === 'left' ? -1 : 1);
    const isOpen = next >= start && next <= moveMonth(start, 11);
    return (
      <Tap
        accessibilityLabel={to === 'left' ? t('Month before') : t('Month after')}
        disabled={!isOpen}
        onPress={() => setFirst(next)}
        style={styles.move}
      >
        <Arrow to={to} tint={isOpen ? looks.paper.ink : looks.paper.line} />
      </Tap>
    );
  };

  return (
    <View>
      <View style={styles.head}>
        {move('left')}
        <Txt weight="bold" accessibilityLiveRegion="polite">
          {t(MONTH_NAMES[monthOf(first) - 1])} {first.slice(0, 4)}
        </Txt>
        {move('right')}
      </View>
      <View style={styles.days}>
        {[...WEEKDAYS.slice(1), WEEKDAYS[0]].map((name) => (
          <View key={name} style={styles.weekday}>
            <Txt size="small" tone="soft">
              {t(name.slice(0, 2))}
            </Txt>
          </View>
        ))}
        {Array.from({ length: empty }, (_, index) => (
          <View key={index} style={styles.day} />
        ))}
        {days.map((day) => {
          const holiday = holidays.find(({ date }) => date === day);
          const isSelected = day === selected;
          const isOver = day <= now || day > addDays(now, 365);
          return (
            <Tap
              key={day}
              accessibilityRole="radio"
              accessibilityLabel={[longDayText(day), holiday && t(holiday.name)]
                .filter(Boolean)
                .join(', ')}
              aria-checked={isSelected}
              disabled={isOver}
              onPress={() => onSelect(day)}
              style={styles.day}
            >
              {/* A new view, because Android forgets the round corners when a colour comes later. */}
              <View
                key={isSelected ? 'selected' : 'open'}
                style={[styles.circle, isSelected && styles.selected]}
              >
                <Txt
                  weight={isSelected ? 'bold' : 'regular'}
                  style={isSelected ? styles.onSelected : isOver && styles.over}
                >
                  {dateOf(day)}
                </Txt>
              </View>
              {holiday && <View style={styles.dot} />}
            </Tap>
          );
        })}
      </View>
      {holidays.length > 0 && (
        <View style={styles.holidays}>
          {holidays.map(({ date, name }) => (
            <Txt key={date} size="small" tone="soft">
              {dayText(date)}: {t(name)}
            </Txt>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  move: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, height: 28, alignItems: 'center' },
  day: { width: `${100 / 7}%`, height: 48, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: color.green },
  onSelected: { color: color.white },
  over: { color: looks.paper.line },
  dot: {
    position: 'absolute',
    bottom: 1,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: color.yellow,
  },
  holidays: { marginTop: 8, gap: 2 },
});
