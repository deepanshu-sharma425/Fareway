import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import type { BudgetTrip } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import { planParams } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { daysText, hoursText, wayText } from '@/lib/trip';
import { color, ease } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export const moneyText = (moneyLeft: number) =>
  moneyLeft >= 0 ? `${formatRupees(moneyLeft)} left` : `${formatRupees(-moneyLeft)} over`;

interface Props {
  trip: BudgetTrip;
  plan: Plan;
  /** The place in the list. The rows come in one after the other. */
  index: number;
  /** Why this place. */
  text: string;
  tag?: string;
}

/** One place that a person can afford. Opens its costs. */
export function PlaceRow({ trip, plan, index, text, tag }: Props) {
  const { place, cost, moneyLeft, daysThere, there } = trip;
  const facts = [
    `${daysText(daysThere)} there`,
    `${hoursText(there.totals.hours)} by ${wayText(there.legs)}`,
  ].join(', ');

  return (
    <Animated.View
      entering={FadeInDown.duration(420)
        .delay(index * 60)
        .easing(ease)}
      layout={LinearTransition.duration(420).easing(ease)}
    >
      <Link href={{ pathname: '/trip', params: { ...planParams(plan), to: place.id } }} asChild>
        <Tap
          accessibilityRole="link"
          accessibilityLabel={[
            tag,
            place.name,
            place.state !== place.name && place.state,
            formatRupees(cost),
            moneyText(moneyLeft),
            facts,
            text,
          ]
            .filter(Boolean)
            .join(', ')}
          style={styles.row}
        >
          {tag && (
            <Txt size="small" weight="medium" tone="green">
              {tag}
            </Txt>
          )}
          <View style={styles.line}>
            <Txt size="title" weight="medium" style={styles.name}>
              {place.name}
            </Txt>
            <Txt size="title" style={styles.tabular}>
              {formatRupees(cost)}
            </Txt>
          </View>
          <View style={styles.line}>
            <Txt tone="soft" style={styles.name}>
              {place.state === place.name ? '' : place.state}
            </Txt>
            <Txt tone={moneyLeft >= 0 ? 'green' : 'red'} style={styles.tabular}>
              {moneyText(moneyLeft)}
            </Txt>
          </View>
          <Txt style={styles.text}>{text}</Txt>
          <Txt tone="soft">{facts}</Txt>
        </Tap>
      </Link>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 20, gap: 2, borderBottomWidth: 1, borderBottomColor: color.line },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  name: { flexShrink: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  text: { marginTop: 6 },
});
