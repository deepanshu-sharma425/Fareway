import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PLACE_PHOTOS } from '@/data/photos';
import { isInSeason } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import { planParams } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { daysText, hoursText, MONTH_NAMES, wayText } from '@/lib/trip';
import { color, ease, looks, WIDE } from '@/theme';

import { Icon, modeIcon } from './Icon';
import { OnSign } from './Look';
import { Picture } from './Picture';
import { Tap } from './Tap';
import { Txt } from './Txt';

export const moneyText = (moneyLeft: number) =>
  moneyLeft >= 0 ? `${formatRupees(moneyLeft)} left` : `${formatRupees(-moneyLeft)} over`;

/** One place below the other on a phone, three next to each other on a computer. */
export function PlaceGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

interface Props {
  trip: BudgetTrip;
  plan: Plan;
  /** The place in the list. The cards come in one after the other. */
  index: number;
  /** Why this place. */
  text: string;
  tag?: string;
}

/** One place that a person can afford: its photo, the price on a road sign, and the way there. */
export function PlaceCard({ trip, plan, index, text, tag }: Props) {
  const isWide = useWindowDimensions().width >= WIDE;
  const { place, mode, cost, moneyLeft, daysThere, there } = trip;
  const state = place.state === place.name ? '' : place.state;
  const way = `${hoursText(there.totals.hours)} by ${wayText(there.legs)}`;
  const stay = `${daysText(daysThere)} there`;
  const month = MONTH_NAMES[plan.month - 1];
  const isGood = isInSeason(place, plan.month);

  const near = useSharedValue(1);
  const zoom = useAnimatedStyle(() => ({ transform: [{ scale: near.get() }] }));
  const zoomTo = (scale: number) => near.set(withTiming(scale, { duration: 700, easing: ease }));

  return (
    <Animated.View
      entering={FadeInDown.duration(480)
        .delay(Math.min(index, 6) * 70)
        .easing(ease)}
      layout={LinearTransition.duration(420).easing(ease)}
      style={[styles.cell, isWide && styles.third]}
    >
      <Link href={{ pathname: '/trip', params: { ...planParams(plan), to: place.id } }} asChild>
        <Tap
          accessibilityRole="link"
          accessibilityLabel={[
            tag,
            place.name,
            state,
            `${formatRupees(cost)} per person`,
            moneyText(moneyLeft),
            way,
            stay,
            isGood && `good in ${month}`,
            text,
          ]
            .filter(Boolean)
            .join(', ')}
          onHoverIn={() => zoomTo(1.05)}
          onHoverOut={() => zoomTo(1)}
        >
          <View style={styles.photo}>
            <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
              <Picture photo={PLACE_PHOTOS[place.id]} style={StyleSheet.absoluteFill} />
            </Animated.View>
            {tag && (
              <View style={styles.tag}>
                <Txt size="small" weight="bold">
                  {tag}
                </Txt>
              </View>
            )}
            <OnSign>
              <View style={styles.price}>
                <Txt size="title" weight="bold" style={styles.tabular}>
                  {formatRupees(cost)}
                </Txt>
                <Txt size="small" tone="soft">
                  per person
                </Txt>
              </View>
            </OnSign>
          </View>
          <View style={styles.line}>
            <Txt size="title" weight="bold" numberOfLines={1} style={styles.name}>
              {place.name}
              {state !== '' && <Txt tone="soft">{`  ${state}`}</Txt>}
            </Txt>
            <Txt weight="semibold" tone={moneyLeft >= 0 ? 'accent' : 'red'} style={styles.tabular}>
              {moneyText(moneyLeft)}
            </Txt>
          </View>
          <Txt style={styles.text}>{text}</Txt>
          <View style={styles.facts}>
            <Icon name={modeIcon(mode)} size={19} tint={looks.paper.soft} />
            <Txt size="small" tone="soft" style={styles.fact}>
              {[way, stay, isGood && `good in ${month.slice(0, 3)}`].filter(Boolean).join(', ')}
            </Txt>
          </View>
        </Tap>
      </Link>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -14, rowGap: 36 },
  cell: { width: '100%', paddingHorizontal: 14 },
  third: { width: '33.333%' },
  photo: { aspectRatio: 3 / 2, overflow: 'hidden' },
  tag: {
    position: 'absolute',
    top: 0,
    left: 0,
    paddingVertical: 5,
    paddingHorizontal: 12,
    backgroundColor: color.yellow,
  },
  price: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    paddingTop: 7,
    paddingBottom: 5,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
    backgroundColor: color.green,
  },
  line: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  name: { flexShrink: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  text: { marginTop: 2 },
  facts: { marginTop: 8, flexDirection: 'row', gap: 8 },
  fact: { flexShrink: 1 },
});
