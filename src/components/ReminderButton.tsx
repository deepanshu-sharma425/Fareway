import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { t } from '@/i18n';
import { dayText, longDayText } from '@/lib/dates';
import type { Day } from '@/lib/dates';
import { remindersFor } from '@/lib/reminders';
import type { SavedTrip } from '@/lib/savedTrip';
import { dropReminder, setReminder } from '@/reminders/phone';
import { color, ease } from '@/theme';

import { Calendar } from './Calendar';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Txt } from './Txt';

const PROBLEMS = {
  late: 'This day is too close for a reminder. Pick a later one.',
  denied:
    'Fareway may not send you messages. Allow it in the settings of your phone, then pick the day again.',
  failed: 'Something went wrong. Try again.',
};

interface Props {
  trip: SavedTrip;
  /** The name of the trip, for people who do not see which row this is in. */
  title: string;
  start: Day | undefined;
  onChange: (start: Day | undefined) => void;
}

/** Asks for the day of the trip, and then the phone reminds the person of it. */
export function ReminderButton({ trip, title, start, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);

  async function choose(day: Day) {
    setProblem(null);
    const result = await setReminder(trip, day).catch(() => 'failed' as const);
    if (result === 'set') onChange(day);
    else setProblem(result);
  }

  async function turnOff() {
    try {
      await dropReminder(trip.id);
      onChange(undefined);
      setOpen(false);
    } catch {
      setProblem('failed');
    }
  }

  function close() {
    setProblem(null);
    setOpen(false);
  }

  const days = start ? remindersFor(trip, start).map(({ day }) => dayText(day)) : [];

  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        accessibilityLabel={
          start
            ? t('Reminder for {title}. You start on {day}', { title, day: longDayText(start) })
            : `${t('Remind me')} ${title}`
        }
        style={styles.button}
      >
        {start && <Animated.View entering={ZoomIn.duration(320).easing(ease)} style={styles.dot} />}
        <Txt weight="semibold" tone="accent">
          {start ? dayText(start) : 'Remind me'}
        </Txt>
      </Tap>
      <Sheet open={open} title="Which day do you start?" onClose={close}>
        <Calendar selected={start ?? null} month={trip.month} onSelect={choose} />
        <View accessibilityLiveRegion="polite" style={styles.note}>
          {problem ? (
            <Animated.View key={problem} entering={FadeIn.duration(200)}>
              <Txt tone="red">{PROBLEMS[problem]}</Txt>
              {problem === 'denied' && (
                <Tap onPress={() => Linking.openSettings()} style={styles.button}>
                  <Txt weight="semibold" tone="accent">
                    Open the settings
                  </Txt>
                </Tap>
              )}
            </Animated.View>
          ) : (
            <Txt>
              {days.length === 2
                ? t('The messages come on {first} and {second}, in the morning.', {
                    first: days[0],
                    second: days[1],
                  })
                : days.length === 1
                  ? t('The message comes on {day}, in the morning.', { day: days[0] })
                  : 'You get a message 30 days before, to book your tickets, and one the day before you go.'}
            </Txt>
          )}
        </View>
        {start && (
          <View style={styles.choice}>
            <Tap onPress={close} style={styles.button}>
              <Txt weight="semibold" tone="accent">
                Done
              </Txt>
            </Tap>
            <Tap onPress={turnOff} style={styles.button}>
              <Txt weight="semibold" tone="soft">
                Turn off the reminder
              </Txt>
            </Tap>
          </View>
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.yellow },
  note: { marginTop: 12 },
  choice: { flexDirection: 'row', gap: 32, marginTop: 4 },
});
