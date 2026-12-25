import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Page } from '@/components/Page';
import { SaveButton } from '@/components/SaveButton';
import { Tap } from '@/components/Tap';
import { legDelay, StopDot, Track } from '@/components/Track';
import { Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { formatRupees } from '@/engine/prosCons';
import { searchTrip } from '@/engine/searchTrip';
import { pricePerPerson } from '@/engine/totals';
import type { Leg, Note, Place } from '@/engine/types';
import { hasServer } from '@/lib/server';
import { countText, hoursText, MONTH_NAMES, peopleText, readTrip, routeId } from '@/lib/trip';
import { color, ease } from '@/theme';

const range = (min: number, max: number) =>
  Math.round(min) === Math.round(max)
    ? formatRupees(min)
    : `${formatRupees(min)} to ${formatRupees(max)}`;

const isLink = (source: string) => /^https:\/\//.test(source);

export default function RouteDetails() {
  const params = useLocalSearchParams();
  const { from, to, month, travellers } = readTrip(params);
  const route = useMemo(() => {
    const { top } = searchTrip(network, { from, to, month, travellers });
    return Object.values(top)
      .flat()
      .find(({ legs }) => routeId(legs) === params.id);
  }, [from, to, month, travellers, params.id]);

  if (!route) {
    return <Page title="Route not found" subtitle="Go back and pick a route from the list." />;
  }

  const { legs, totals, pros, cons } = route;
  const facts = [
    `About ${hoursText(totals.hours)}`,
    totals.changes === 0 ? 'no changes' : countText(totals.changes, 'change'),
    ...(totals.nights.length > 0 ? [countText(totals.nights.length, 'night stay')] : []),
  ].join(', ');

  return (
    <Page
      title={range(totals.priceMin, totals.priceMax)}
      subtitle={`Estimate per person. ${facts}.`}
      action={
        hasServer && <SaveButton trip={{ from, to, month, travellers, route: routeId(legs) }} />
      }
    >
      {travellers > 1 && (
        <Txt tone="soft" style={styles.group}>
          {range(totals.priceMin * travellers, totals.priceMax * travellers)} for{' '}
          {peopleText(travellers)}
        </Txt>
      )}

      <View style={styles.timeline}>
        {legs.map((leg, index) => (
          <TimelineLeg
            key={leg.connection.id}
            leg={leg}
            index={index}
            travellers={travellers}
            nights={totals.nights.filter(({ legIndex }) => legIndex === index).length}
          />
        ))}
        <TimelineStop place={legs[legs.length - 1].to} delay={legDelay(legs.length)} isEnd />
      </View>

      <Notes title="Good" notes={pros} delay={200} />
      <Notes title="Keep in mind" notes={cons} delay={280} />
      <Txt size="small" tone="soft" style={styles.group}>
        Prices for {MONTH_NAMES[month - 1]} can change. Check them before you book.
      </Txt>
    </Page>
  );
}

function TimelineStop(props: { place: Place; delay: number; isEnd?: boolean }) {
  const { place, delay, isEnd } = props;
  return (
    <View style={styles.line}>
      <View style={styles.rail}>
        <StopDot delay={delay} isEnd={isEnd} />
      </View>
      <Txt weight="semibold">
        {place.name}
        <Txt tone="soft"> {place.altitudeM.toLocaleString('en-IN')} m</Txt>
      </Txt>
    </View>
  );
}

function TimelineLeg(props: { leg: Leg; index: number; travellers: number; nights: number }) {
  const { leg, index, travellers, nights } = props;
  const { connection, from } = leg;
  const price = pricePerPerson(leg, travellers);
  const { source, status } = connection;

  return (
    <View>
      <TimelineStop place={from} delay={legDelay(index)} />
      <View style={styles.line}>
        <View style={[styles.rail, styles.railTall]}>
          <Track mode={connection.mode} axis="y" delay={legDelay(index)} />
        </View>
        <Animated.View
          entering={FadeInDown.duration(420).delay(legDelay(index)).easing(ease)}
          style={styles.leg}
        >
          <Txt>{connection.label}</Txt>
          <Txt tone="soft" style={styles.tabular}>
            {hoursText(connection.hours)}, {range(price.min, price.max)}
          </Txt>
          {nights > 0 && (
            <Txt tone="soft">Includes time for {countText(nights, 'night')} in a hotel</Txt>
          )}
          {status === 'checked' && isLink(source) ? (
            <Tap
              accessibilityRole="link"
              onPress={() => Linking.openURL(source)}
              hitSlop={{ top: 14, bottom: 14, right: 14 }}
              style={styles.source}
            >
              <Txt size="small" weight="medium" tone="green">
                See where this fare is from
              </Txt>
            </Tap>
          ) : (
            <Txt size="small" tone="soft">
              Our own estimate
            </Txt>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

function Notes({ title, notes, delay }: { title: string; notes: readonly Note[]; delay: number }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(420).delay(delay).easing(ease)}
      style={styles.notes}
    >
      <Txt accessibilityRole="header" weight="semibold">
        {title}
      </Txt>
      {notes.map(({ text, detail }) => (
        <Txt key={text}>
          {text}
          {detail && <Txt tone="soft">. {detail}</Txt>}
        </Txt>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 12 },
  tabular: { fontVariant: ['tabular-nums'] },
  timeline: { marginTop: 12, marginBottom: 12 },
  line: { flexDirection: 'row', gap: 16 },
  rail: { width: 9, height: 24, justifyContent: 'center' },
  railTall: { height: 'auto', marginVertical: -7 },
  leg: { flex: 1, paddingTop: 4, paddingBottom: 24, gap: 2 },
  source: { alignSelf: 'flex-start' },
  notes: { paddingVertical: 20, gap: 6, borderTopWidth: 1, borderTopColor: color.line },
});
