import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Page } from '@/components/Page';
import { Picture } from '@/components/Picture';
import { ReminderButton } from '@/components/ReminderButton';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { findCity, getNetwork } from '@/data/network';
import { PLACE_PHOTOS } from '@/data/photos';
import { formatRupees } from '@/engine/prosCons';
import { findPlace } from '@/engine/searchTrip';
import { getTotals } from '@/engine/totals';
import { t } from '@/i18n';
import { messageOf } from '@/lib/api';
import type { Day } from '@/lib/dates';
import type { SavedTrip } from '@/lib/savedTrip';
import { hoursText, legsOf, MONTH_NAMES, peopleText, rangeText } from '@/lib/trip';
import { canRemind } from '@/reminders/phone';
import { useReminders } from '@/reminders/useReminders';
import { useSavedTrips } from '@/saved/SavedTripsProvider';
import { ease, looks } from '@/theme';

export default function Saved() {
  const { trips, problem, reload } = useSavedTrips();
  const { starts, change } = useReminders();

  return (
    <Page title="Saved trips">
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
      {trips?.length === 0 && (
        <Txt tone="soft">Nothing here yet. Open a route and tap Save to keep it.</Txt>
      )}
      {trips?.map((trip, index) => (
        <Animated.View
          key={trip.id}
          entering={FadeInDown.duration(420)
            .delay(index * 50)
            .easing(ease)}
          exiting={FadeOut.duration(180)}
          layout={LinearTransition.duration(420).easing(ease)}
        >
          <SavedRow
            trip={trip}
            delay={index * 50}
            start={starts[trip.id]}
            onRemind={(start) => change(trip.id, start)}
          />
        </Animated.View>
      ))}
    </Page>
  );
}

interface RowProps {
  trip: SavedTrip;
  delay: number;
  /** The day of the trip, when there is a reminder. */
  start: Day | undefined;
  onRemind: (start: Day | undefined) => void;
}

function SavedRow({ trip, delay, start, onRemind }: RowProps) {
  const { remove } = useSavedTrips();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const { id, from, to, month, travellers, route } = trip;
  const legs = legsOf(route, from);
  const totals = legs && getTotals(legs, travellers);
  const title = rangeText(t(findCity(from)?.name ?? from), t(findPlace(getNetwork(from), to).name));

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
      {to in PLACE_PHOTOS && <Picture photo={PLACE_PHOTOS[to]} style={styles.photo} />}
      <View style={styles.texts}>
        <View style={styles.numbers}>
          <Txt size="title" weight="bold" style={styles.title}>
            {title}
          </Txt>
          {totals && <Txt style={styles.hours}>{hoursText(totals.hours)}</Txt>}
        </View>
        {legs && <RouteLine legs={legs} delay={delay} />}
        <Txt style={styles.tabular}>
          {totals
            ? t('{price} per person', {
                price: rangeText(formatRupees(totals.priceMin), formatRupees(totals.priceMax)),
              })
            : 'This route is not in Fareway any more.'}
        </Txt>
      </View>
    </>
  );

  return (
    <View style={styles.row}>
      {legs ? (
        <Link
          href={{ pathname: '/route', params: { from, to, month, travellers, id: route } }}
          asChild
        >
          <Tap accessibilityRole="link" style={styles.about}>
            {about}
          </Tap>
        </Link>
      ) : (
        <View style={styles.about}>{about}</View>
      )}
      <View style={styles.footer}>
        <Txt tone="soft">
          {start
            ? peopleText(travellers)
            : `${t(MONTH_NAMES[month - 1])}, ${peopleText(travellers)}`}
        </Txt>
        <View style={styles.actions}>
          {canRemind && legs && (
            <ReminderButton trip={trip} title={title} start={start} onChange={onRemind} />
          )}
          <Tap
            onPress={removeTrip}
            disabled={busy}
            accessibilityLabel={`${t('Remove')} ${title}`}
            style={styles.action}
          >
            <Txt weight="semibold" tone="soft">
              Remove
            </Txt>
          </Tap>
        </View>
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
  row: {
    paddingTop: 20,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  about: { flexDirection: 'row', gap: 18 },
  photo: { width: 104, height: 104 },
  texts: { flex: 1, gap: 4 },
  numbers: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  // On a very small phone the buttons go below the text.
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  title: { flexShrink: 1 },
  hours: { flexShrink: 0, fontVariant: ['tabular-nums'] },
  tabular: { fontVariant: ['tabular-nums'] },
  action: { height: 48, justifyContent: 'center', alignSelf: 'flex-start' },
});
