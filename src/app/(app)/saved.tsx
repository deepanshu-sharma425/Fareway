import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { OnSign } from '@/components/Look';
import { Page } from '@/components/Page';
import { Picture } from '@/components/Picture';
import { ReminderButton } from '@/components/ReminderButton';
import { Shade } from '@/components/Shade';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { findCity, getNetwork } from '@/data/network';
import { PLACE_PHOTOS } from '@/data/photos';
import { findPlace } from '@/engine/searchTrip';
import { getTotals } from '@/engine/totals';
import { t } from '@/i18n';
import { messageOf } from '@/lib/api';
import { daysBetween, today } from '@/lib/dates';
import type { Day } from '@/lib/dates';
import type { SavedTrip } from '@/lib/savedTrip';
import {
  countText,
  hoursText,
  legsOf,
  MONTH_NAMES,
  peopleText,
  priceText,
  rangeText,
} from '@/lib/trip';
import { canRemind } from '@/reminders/phone';
import { useReminders } from '@/reminders/useReminders';
import { useSavedTrips } from '@/saved/SavedTripsProvider';
import { color, ease, looks, radius, WIDE } from '@/theme';

export default function Saved() {
  const { trips, problem, reload } = useSavedTrips();
  const { starts, change } = useReminders();
  const isWide = useWindowDimensions().width >= WIDE;

  return (
    <Page isTab title={t('Saved trips')}>
      {!trips && !problem && <TravelLine active={false} busy />}
      {problem !== '' && (
        <View accessibilityLiveRegion="polite">
          <Txt>{problem}</Txt>
          <Tap onPress={reload} style={styles.action}>
            <Txt weight="semibold" tone="accent">
              Try again
            </Txt>
          </Tap>
        </View>
      )}
      {trips?.length === 0 && <Empty />}
      <View style={styles.list}>
        {trips?.map((trip, index) => (
          <Animated.View
            key={trip.id}
            entering={FadeInDown.duration(420)
              .delay(index * 50)
              .easing(ease)}
            exiting={FadeOut.duration(180)}
            layout={LinearTransition.duration(420).easing(ease)}
            style={[styles.cell, isWide && styles.half]}
          >
            <SavedCard
              trip={trip}
              delay={index * 50}
              start={starts[trip.id]}
              onRemind={(start) => change(trip.id, start)}
            />
          </Animated.View>
        ))}
      </View>
    </Page>
  );
}

function Empty() {
  return (
    <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.empty}>
      <View style={styles.heart}>
        <Icon name="heart" size={34} tint={looks.paper.accent} />
      </View>
      <Txt size="title" weight="bold" style={styles.center}>
        Nothing saved yet
      </Txt>
      <Txt tone="soft" style={styles.center}>
        Open a route and tap the heart. It stays here, on all your devices.
      </Txt>
      <View style={styles.look}>
        <Button label="Look at places" onPress={() => router.replace('/compare')} />
      </View>
    </Animated.View>
  );
}

interface CardProps {
  trip: SavedTrip;
  delay: number;
  /** The day of the trip, when there is a reminder. */
  start: Day | undefined;
  onRemind: (start: Day | undefined) => void;
}

function SavedCard({ trip, delay, start, onRemind }: CardProps) {
  const { remove } = useSavedTrips();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const { id, from, to, month, travellers, route } = trip;
  const legs = legsOf(route, from);
  const totals = legs && getTotals(legs, travellers);
  const place = t(findPlace(getNetwork(from), to).name);
  const title = rangeText(t(findCity(from)?.name ?? from), place);
  const daysLeft = start ? daysBetween(today(), start) : null;

  async function removeTrip() {
    setBusy(true);
    try {
      await remove(id);
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  }

  const about = (
    <>
      <View style={styles.photo}>
        {to in PLACE_PHOTOS && <Picture photo={PLACE_PHOTOS[to]} style={StyleSheet.absoluteFill} />}
        <Shade at="bottom" size="80%" />
        {daysLeft !== null && daysLeft >= 0 && (
          <View style={styles.soon}>
            <Icon name="calendar" size={16} tint={color.ink} />
            <Txt size="small" weight="bold">
              {daysLeft === 0 ? 'Today' : t('in {days}', { days: countText(daysLeft, 'day') })}
            </Txt>
          </View>
        )}
        <OnSign>
          <View style={styles.onPhoto}>
            <Txt size="title" weight="bold">
              {title}
            </Txt>
            <Txt size="small">
              {start
                ? peopleText(travellers)
                : `${t(MONTH_NAMES[month - 1])}, ${peopleText(travellers)}`}
            </Txt>
          </View>
        </OnSign>
      </View>
      <View style={styles.numbers}>
        <Txt weight="bold" style={styles.tabular}>
          {totals
            ? priceText(totals.priceMin, totals.priceMax)
            : 'This route is not in Fareway any more.'}
        </Txt>
        {totals && (
          <Txt tone="soft" style={styles.tabular}>
            {hoursText(totals.hours)}
          </Txt>
        )}
      </View>
      {legs && <RouteLine legs={legs} delay={delay} />}
    </>
  );

  return (
    <View>
      {legs ? (
        <Link
          href={{ pathname: '/route', params: { from, to, month, travellers, id: route } }}
          asChild
        >
          <Tap accessibilityRole="link">{about}</Tap>
        </Link>
      ) : (
        about
      )}
      <View style={styles.footer}>
        {canRemind && legs && (
          <ReminderButton trip={trip} title={title} start={start} onChange={onRemind} />
        )}
        <Tap
          onPress={removeTrip}
          disabled={busy}
          accessibilityLabel={`${t('Remove')} ${title}`}
          style={styles.remove}
        >
          <Icon name="trash" size={19} tint={looks.paper.soft} />
          <Txt weight="semibold" tone="soft">
            Remove
          </Txt>
        </Tap>
      </View>
      {problem !== '' && (
        <Txt size="small" tone="red" accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -12, rowGap: 28 },
  cell: { width: '100%', paddingHorizontal: 12 },
  half: { width: '50%' },
  photo: {
    height: 190,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    borderRadius: radius.photo,
    backgroundColor: color.green,
  },
  soon: {
    position: 'absolute',
    top: 14,
    left: 14,
    paddingVertical: 4,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: radius.tag,
    backgroundColor: color.yellow,
  },
  onPhoto: { paddingHorizontal: 18, paddingBottom: 14 },
  numbers: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  footer: { marginTop: 4, flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  remove: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabular: { fontVariant: ['tabular-nums'] },
  action: { height: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  empty: { paddingTop: 32, alignItems: 'center', alignSelf: 'center', maxWidth: 340, gap: 8 },
  heart: {
    width: 76,
    height: 76,
    marginBottom: 12,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: looks.paper.chosen,
  },
  center: { textAlign: 'center' },
  look: { width: 240, marginTop: 16 },
});
