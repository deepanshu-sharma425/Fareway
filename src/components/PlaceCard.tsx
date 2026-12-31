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
import { color, ease, looks, radius, WIDE } from '@/theme';

import { Count } from './Count';
import { weatherIcon } from './drawings';
import { Icon, modeIcon } from './Icon';
import type { IconName } from './Icon';
import { OnSign } from './Look';
import { leaveFrom } from './photoMove';
import { Picture } from './Picture';
import { Shade } from './Shade';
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

/** What a trip has left from the budget, on a ground of its own. */
export function MoneyTag({ moneyLeft }: { moneyLeft: number }) {
  const isFine = moneyLeft >= 0;
  return (
    <View style={[styles.money, !isFine && styles.moneyOver]}>
      <Txt
        size="small"
        weight="bold"
        tone={isFine ? 'accent' : 'red'}
        numberOfLines={1}
        style={styles.tabular}
      >
        {moneyText(moneyLeft)}
      </Txt>
    </View>
  );
}

interface Props {
  trip: BudgetTrip;
  plan: Plan;
  /** The place in the list. The cards come in one after the other. */
  index: number;
  /** Why this place. */
  text: string;
  tag?: string | null;
  /** Half as wide and without the reason, for a long list. */
  compact?: boolean;
  /** Only for looking at. Someone without an account can't open the page of a trip. */
  still?: boolean;
  /** More below the card, such as a button to vote. */
  children?: ReactNode;
}

/** One place that a person can afford: its photo with the price on it, and the way there. */
export function PlaceCard(props: Props) {
  const { trip, plan, index, text, tag, compact = false, still = false, children } = props;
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
      style={[
        styles.cell,
        compact && styles.half,
        isWide && (compact ? styles.quarter : styles.third),
      ]}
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
          style={styles.card}
          onPressIn={measure}
          onHoverIn={() => zoomTo(1.05)}
          onHoverOut={() => zoomTo(1)}
        >
          <View ref={photoRef} style={[styles.photo, compact && styles.square]}>
            <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
              <Picture photo={PLACE_PHOTOS[place.id]} style={StyleSheet.absoluteFill} />
            </Animated.View>
            <Shade at="bottom" size="70%" />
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
              <View style={[styles.onPhoto, compact && styles.stacked]}>
                <View style={styles.names}>
                  <Txt
                    size={compact ? 'body' : 'title'}
                    weight="bold"
                    numberOfLines={compact ? 1 : 2}
                    style={!compact && styles.name}
                  >
                    {name}
                  </Txt>
                  {!compact && state !== '' && (
                    <Txt size="small" numberOfLines={1}>
                      {state}
                    </Txt>
                  )}
                </View>
                <View style={!compact && styles.price}>
                  <Count
                    value={cost}
                    format={formatRupees}
                    size={compact ? 'body' : 'title'}
                    weight="bold"
                    style={styles.tabular}
                  />
                  {!compact && <Txt size="small">per person</Txt>}
                </View>
              </View>
            </OnSign>
          </View>
          <View style={styles.facts}>
            <Fact icon={modeIcon(mode)} text={compact ? hoursText(there.totals.hours) : way} />
            {!compact && <Fact icon="calendar" text={stay} />}
            {!compact && isFull && <Fact icon="users" text={isFull} />}
            {!compact && goodText && (
              <Fact
                icon={weatherIcon(place, plan.month)}
                text={t(goodText, { month: t(month.slice(0, 3)) })}
              />
            )}
            <MoneyTag moneyLeft={moneyLeft} />
          </View>
          {!compact && <Txt style={styles.text}>{text}</Txt>}
        </Tap>
      </Link>
      {children}
    </Animated.View>
  );
}

const Fact = ({ icon, text }: { icon: IconName; text: string }) => (
  <View style={styles.fact}>
    <Icon name={icon} size={17} tint={looks.paper.soft} />
    <Txt size="small" tone="soft">
      {text}
    </Txt>
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.photo,
    backgroundColor: color.white,
    boxShadow: '0 4px 18px rgba(7, 76, 64, 0.11)',
    paddingBottom: 14,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8, rowGap: 32 },
  cell: { width: '100%', paddingHorizontal: 8 },
  half: { width: '50%', marginBottom: -8 },
  third: { width: '33.333%' },
  quarter: { width: '25%' },
  photo: {
    aspectRatio: 4 / 3,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    borderRadius: radius.photo,
  },
  square: { aspectRatio: 0.9 },
  tag: {
    position: 'absolute',
    top: 14,
    left: 14,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: radius.tag,
    backgroundColor: color.yellow,
  },
  onPhoto: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
  },
  stacked: {
    paddingHorizontal: 14,
    paddingBottom: 11,
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 0,
  },
  names: { flexShrink: 1 },
  name: { fontSize: 26, lineHeight: 32 },
  price: { flexShrink: 0, alignItems: 'flex-end' },
  tabular: { fontVariant: ['tabular-nums'] },
  money: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: radius.tag,
    backgroundColor: looks.paper.chosen,
  },
  moneyOver: { backgroundColor: '#FBE9E7' },
  facts: {
    marginTop: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 14,
    rowGap: 8,
  },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { marginTop: 8, paddingHorizontal: 12 },
});
