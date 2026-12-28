import { Link } from 'expo-router';
import { useRef } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeInLeft,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PLACE_PHOTOS } from '@/data/photos';
import { isInSeason } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { crowdIn } from '@/engine/crowds';
import { formatRupees } from '@/engine/prosCons';
import { isSnowTrip } from '@/engine/reasons';
import { t } from '@/i18n';
import { readWishes } from '@/lib/matches';
import { planParams } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { daysText, hoursText, MONTH_NAMES, wayText } from '@/lib/trip';
import { color, ease, looks, WIDE } from '@/theme';

import { Count } from './Count';
import { Icon, modeIcon } from './Icon';
import { OnSign } from './Look';
import { leaveFrom } from './photoMove';
import { Picture } from './Picture';
import { Tap } from './Tap';
import { Txt } from './Txt';

export const moneyText = (moneyLeft: number) =>
  moneyLeft >= 0
    ? t('{price} left', { price: formatRupees(moneyLeft) })
    : t('{price} over', { price: formatRupees(-moneyLeft) });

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
  tag?: string | null;
  /** Only for looking at. Someone without an account can't open the page of a trip. */
  still?: boolean;
  /** More below the card, such as a button to vote. */
  children?: ReactNode;
}

/** One place that a person can afford: its photo, the price on a road sign, and the way there. */
export function PlaceCard({ trip, plan, index, text, tag, still = false, children }: Props) {
  const isWide = useWindowDimensions().width >= WIDE;
  const { place, mode, cost, moneyLeft, daysThere, there } = trip;
  const name = t(place.name);
  const state = place.state === place.name ? '' : t(place.state);
  const way = t('{hours} by {way}', {
    hours: hoursText(there.totals.hours),
    way: wayText(there.legs),
  });
  const stay = t('{days} there', { days: daysText(daysThere) });
  const month = MONTH_NAMES[plan.month - 1];
  const goodText = isSnowTrip(place, readWishes(plan), plan.month)
    ? 'snow in {month}'
    : isInSeason(place, plan.month) && 'good in {month}';
  const isFull = crowdIn(place, plan.month) === 4 && t('very full');

  const near = useSharedValue(1);
  const zoom = useAnimatedStyle(() => ({ transform: [{ scale: near.get() }] }));
  const zoomTo = (scale: number) => near.set(withTiming(scale, { duration: 700, easing: ease }));

  /** The next page starts its photo where this one is. */
  const photoRef = useRef<ComponentRef<typeof View>>(null);
  const measure = () =>
    photoRef.current?.measureInWindow((x, y, width, height) =>
      leaveFrom(PLACE_PHOTOS[place.id], { x, y, width, height }),
    );

  return (
    <Animated.View
      entering={FadeInDown.duration(480)
        .delay(Math.min(index, 6) * 70)
        .easing(ease)}
      exiting={FadeOut.duration(160)}
      layout={LinearTransition.duration(420).easing(ease)}
      style={[styles.cell, isWide && styles.third]}
    >
      <Link
        href={{ pathname: '/trip', params: { ...planParams(plan), to: place.id } }}
        disabled={still}
        asChild
      >
        <Tap
          accessibilityRole={still ? 'text' : 'link'}
          disabled={still}
          accessibilityLabel={[
            tag && t(tag),
            name,
            state,
            t('{price} per person', { price: formatRupees(cost) }),
            moneyText(moneyLeft),
            way,
            stay,
            goodText && t(goodText, { month: t(month) }),
            isFull,
            text,
          ]
            .filter(Boolean)
            .join(', ')}
          onPressIn={measure}
          onHoverIn={() => zoomTo(1.05)}
          onHoverOut={() => zoomTo(1)}
        >
          <View ref={photoRef} style={styles.photo}>
            <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
              <Picture photo={PLACE_PHOTOS[place.id]} style={StyleSheet.absoluteFill} />
            </Animated.View>
            {tag && (
              <Animated.View
                key={tag}
                entering={FadeInLeft.duration(360).delay(160).easing(ease)}
                style={styles.tag}
              >
                <Txt size="small" weight="bold">
                  {tag}
                </Txt>
              </Animated.View>
            )}
            <OnSign>
              <View style={styles.price}>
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
            </OnSign>
          </View>
          <View style={styles.line}>
            <Txt size="title" weight="bold" numberOfLines={1} style={styles.name}>
              {name}
              {state !== '' && <Txt tone="soft">{`  ${state}`}</Txt>}
            </Txt>
            <Txt
              weight="semibold"
              tone={moneyLeft >= 0 ? 'accent' : 'red'}
              style={[styles.tabular, styles.money]}
            >
              {moneyText(moneyLeft)}
            </Txt>
          </View>
          <Txt style={styles.text}>{text}</Txt>
          <View style={styles.facts}>
            <Icon name={modeIcon(mode)} size={19} tint={looks.paper.soft} />
            <Txt size="small" tone="soft" style={styles.fact}>
              {[way, stay, goodText && t(goodText, { month: t(month.slice(0, 3)) }), isFull]
                .filter(Boolean)
                .join(', ')}
            </Txt>
          </View>
        </Tap>
      </Link>
      {children}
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
  money: { flexShrink: 0 },
  text: { marginTop: 2 },
  facts: { marginTop: 8, flexDirection: 'row', gap: 8 },
  fact: { flexShrink: 1 },
});
