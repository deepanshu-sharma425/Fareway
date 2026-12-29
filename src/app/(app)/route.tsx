import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BookingRow } from '@/components/BookingRow';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Icon, modeIcon } from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { Columns, Page } from '@/components/Page';
import { SaveButton } from '@/components/SaveButton';
import { Tap } from '@/components/Tap';
import { legDelay, StopDot, Track } from '@/components/Track';
import { Txt } from '@/components/Txt';
import { getNetwork } from '@/data/network';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import { mayNeedChange } from '@/engine/prosCons';
import { searchTrip } from '@/engine/searchTrip';
import { pricePerPerson } from '@/engine/totals';
import type { Leg, Note, Place } from '@/engine/types';
import { t } from '@/i18n';
import { ticketLink } from '@/lib/booking';
import { hasServer } from '@/lib/server';
import {
  countText,
  DESTINATIONS,
  hoursText,
  labelText,
  MONTH_NAMES,
  peopleText,
  priceText,
  rangeText,
  readTrip,
  routeId,
} from '@/lib/trip';
import { ease, looks, radius, WIDE } from '@/theme';

const isLink = (source: string) => /^https:\/\//.test(source);

export default function RouteDetails() {
  const isWide = useWindowDimensions().width >= WIDE;
  const params = useLocalSearchParams();
  const { from, to, month, travellers } = readTrip(params);
  const route = useMemo(() => {
    const { top } = searchTrip(getNetwork(from), { from, to, month, travellers });
    return Object.values(top)
      .flat()
      .find(({ legs }) => routeId(legs) === params.id);
  }, [from, to, month, travellers, params.id]);

  if (!route) {
    const goal = DESTINATIONS.find(({ id }) => id === to)?.name ?? '';
    return (
      <Page title="Route not found" subtitle="Go back and pick a route from the list.">
        <Button
          label={t('Compare all routes to {place}', { place: t(goal) })}
          onPress={() =>
            router.replace({ pathname: '/routes', params: { from, to, month, travellers } })
          }
        />
      </Page>
    );
  }

  const { legs, totals, pros, cons } = route;
  const { changes, nights } = totals;
  const facts = (
    <Facts
      facts={[
        { icon: 'clock', value: hoursText(totals.hours), about: t('one way') },
        ...(changes > 0 || !mayNeedChange(legs)
          ? [
              {
                icon: modeIcon(legs[0].connection.mode),
                value: String(changes),
                about: t(changes === 1 ? 'change' : 'changes'),
              },
            ]
          : []),
        ...(nights.length > 0
          ? [
              {
                icon: 'hotel' as const,
                value: String(nights.length),
                about: t(nights.length === 1 ? 'night stay' : 'night stays'),
              },
            ]
          : []),
      ]}
    />
  );

  const timeline = (
    <>
      {facts}
      {travellers > 1 && (
        <Txt tone="soft" style={styles.group}>
          {t('{price} for {people}', {
            price: priceText(totals.priceMin * travellers, totals.priceMax * travellers),
            people: peopleText(travellers),
          })}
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
    </>
  );

  const advice = (
    <>
      <Notes title="Good" icon="check" notes={pros} delay={200} />
      <Notes title="Keep in mind" icon="alert" notes={cons} delay={280} />
      {legs.some((leg) => ticketLink(leg)) && (
        <Animated.View
          entering={FadeInDown.duration(420).delay(360).easing(ease)}
          style={styles.notes}
        >
          <Txt accessibilityRole="header" size="title" weight="bold">
            Book it
          </Txt>
          <View style={styles.booking}>
            {legs.map((leg) => {
              const link = ticketLink(leg);
              return (
                link && (
                  <BookingRow
                    key={leg.connection.id}
                    icon={modeIcon(leg.connection.mode)}
                    text={rangeText(t(leg.from.name), t(leg.to.name))}
                    link={link}
                  />
                )
              );
            })}
          </View>
          <Txt size="small" tone="soft" style={styles.group}>
            {t(
              'Fareway sells nothing. Prices for {month} can change, so check them on these sites.',
              { month: t(MONTH_NAMES[month - 1]) },
            )}
          </Txt>
        </Animated.View>
      )}
    </>
  );

  return (
    <Page
      title={priceText(totals.priceMin, totals.priceMax)}
      subtitle={[
        rangeText(t(legs[0].from.name), t(legs[legs.length - 1].to.name)),
        t('estimate per person'),
      ].join(' · ')}
      photos={[PLACE_PHOTOS[to], ...SIGHTS[to].map(({ photo }) => photo)]}
      action={
        hasServer && <SaveButton trip={{ from, to, month, travellers, route: routeId(legs) }} />
      }
    >
      {isWide ? (
        <Columns side={advice}>{timeline}</Columns>
      ) : (
        <>
          {timeline}
          {advice}
        </>
      )}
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
      <Txt weight="bold">
        {t(place.name)}
        <Txt tone="soft">
          {' '}
          {t('{height} m', { height: place.altitudeM.toLocaleString('en-IN') })}
        </Txt>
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
          <View style={styles.way}>
            <Icon name={modeIcon(connection.mode)} tint={looks.paper.accent} />
            <Txt weight="semibold" style={styles.wayName}>
              {labelText(connection.label)}
            </Txt>
          </View>
          <Txt tone="soft" style={styles.tabular}>
            {hoursText(connection.hours)}, {priceText(price.min, price.max)}
          </Txt>
          {nights > 0 && (
            <Txt tone="soft">
              {t('Includes time for {nights} in a hotel', { nights: countText(nights, 'night') })}
            </Txt>
          )}
          {status === 'checked' && isLink(source) ? (
            <Tap
              accessibilityRole="link"
              onPress={() => Linking.openURL(source)}
              hitSlop={{ top: 14, bottom: 14, right: 14 }}
              style={styles.source}
            >
              <Txt size="small" weight="semibold" tone="accent">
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

function Notes(props: { title: string; icon: IconName; notes: readonly Note[]; delay: number }) {
  const { title, icon, notes, delay } = props;
  const isGood = icon === 'check';
  return (
    <Animated.View
      entering={FadeInDown.duration(420).delay(delay).easing(ease)}
      style={styles.notes}
    >
      <Txt accessibilityRole="header" size="title" weight="bold">
        {title}
      </Txt>
      {notes.map(({ text, detail }) => (
        <View key={text} style={styles.note}>
          <View style={[styles.noteIcon, !isGood && styles.careful]}>
            <Icon name={icon} size={16} tint={isGood ? looks.paper.accent : looks.paper.ink} />
          </View>
          <Txt style={styles.wayName}>
            {t(text)}
            {detail && <Txt tone="soft">. {t(detail)}</Txt>}
          </Txt>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: 16 },
  tabular: { fontVariant: ['tabular-nums'] },
  timeline: { marginTop: 24, marginBottom: 12 },
  line: { flexDirection: 'row', gap: 16 },
  rail: { width: 9, height: 24, justifyContent: 'center' },
  railTall: { height: 'auto', marginVertical: -7 },
  leg: {
    flex: 1,
    marginTop: 10,
    marginBottom: 24,
    padding: 16,
    gap: 2,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  way: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wayName: { flexShrink: 1 },
  source: { alignSelf: 'flex-start' },
  notes: { marginTop: 28, gap: 12 },
  note: { flexDirection: 'row', gap: 12 },
  noteIcon: {
    width: 28,
    height: 28,
    marginTop: -1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: looks.paper.chosen,
  },
  careful: { backgroundColor: '#FFF1C2' },
  booking: { gap: 10 },
});
