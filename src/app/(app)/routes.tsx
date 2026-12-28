import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { EstimateNote } from '@/components/EstimateNote';
import { Icon, modeIcon } from '@/components/Icon';
import { Page } from '@/components/Page';
import { Blank, Sentence } from '@/components/Sentence';
import { Tabs } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { FromBlank, MonthBlank, PeopleBlank } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { getNetwork } from '@/data/network';
import { PLACE_PHOTOS } from '@/data/photos';
import { formatRupees } from '@/engine/prosCons';
import { searchTrip } from '@/engine/searchTrip';
import type { Filter, RankedRoute, TripQuery } from '@/engine/types';
import { t } from '@/i18n';
import { useChangedStart } from '@/lib/start';
import {
  DESTINATIONS,
  hoursText,
  labelText,
  MONTH_NAMES,
  rangeText,
  readChoice,
  readTrip,
  routeId,
} from '@/lib/trip';
import { ease, looks, WIDE } from '@/theme';

const FILTERS: { value: Filter; name: string }[] = [
  { value: 'mix', name: 'Best mix' },
  { value: 'price', name: 'Price' },
  { value: 'comfort', name: 'Comfort' },
];

const listDestinations = () =>
  DESTINATIONS.map(({ id, name, state, entry }) => ({
    value: id,
    name: t(name),
    detail: entry && state !== name ? state : undefined,
  })).sort((a, b) => a.name.localeCompare(b.name));

export default function Routes() {
  const params = useLocalSearchParams();
  const [trip, setTrip] = useState(() => readTrip(params));
  const from = useChangedStart(trip.from);
  const change = (part: Partial<TripQuery>) => setTrip((old) => ({ ...old, ...part }));
  const { month, travellers } = trip;
  // The new start can be the goal of the trip. Then readTrip picks another goal.
  const { to } = readTrip({ ...trip, from });
  const [filter, setFilter] = useState<Filter>(() =>
    readChoice<Filter>(params.filter, ['mix', 'price', 'comfort'], 'mix'),
  );
  const query = useMemo(() => ({ from, to, month, travellers }), [from, to, month, travellers]);
  const network = getNetwork(from);
  const result = useMemo(() => searchTrip(network, query), [network, query]);
  const routes = result.top[filter];
  const monthName = t(MONTH_NAMES[month - 1]);
  const isWide = useWindowDimensions().width >= WIDE;
  // What each order starts with, so nobody has to open a tab to compare them.
  const tabs = FILTERS.map((tab) => {
    const first = result.top[tab.value][0]?.totals;
    return {
      ...tab,
      detail: first && `${formatRupees(first.priceMin)}, ${hoursText(first.hours)}`,
    };
  });

  return (
    <Page
      photo={PLACE_PHOTOS[to]}
      head={
        <>
          <Sentence
            text="From {city} to {place} in {month} for {people}"
            blanks={{
              city: <FromBlank city={from} />,
              place: (
                <Blank
                  title="Where are you going?"
                  options={listDestinations().filter(({ value }) => value !== from)}
                  selected={to}
                  onSelect={(next) => change({ to: next })}
                />
              ),
              month: <MonthBlank selected={month} onSelect={(next) => change({ month: next })} />,
              people: (
                <PeopleBlank
                  selected={travellers}
                  onSelect={(next) => change({ travellers: next })}
                />
              ),
            }}
          />
          <Txt tone="soft">Prices are for each person, one way.</Txt>
        </>
      }
    >
      {result.trainMessage && <Txt style={styles.message}>{result.trainMessage}</Txt>}
      {routes.length > 0 && <Tabs tabs={tabs} selected={filter} onSelect={setFilter} />}
      <View style={isWide && styles.grid}>
        {routes.map((route, index) => (
          <Animated.View
            key={routeId(route.legs)}
            entering={FadeInDown.duration(420)
              .delay(index * 70)
              .easing(ease)}
            layout={LinearTransition.duration(420).easing(ease)}
            style={isWide && styles.cell}
          >
            <RouteRow route={route} query={query} delay={index * 70} />
          </Animated.View>
        ))}
      </View>
      {routes.length === 0 && (
        <Txt size="title">
          {t('No route is open in {month}. Try another month.', { month: monthName })}
        </Txt>
      )}

      {routes.length > 0 && (
        <View style={styles.note}>
          <EstimateNote legs={routes.flatMap(({ legs }) => legs)} />
        </View>
      )}

      {result.notSuggested.length > 0 && (
        <View style={styles.closed}>
          <Txt accessibilityRole="header" weight="bold">
            {t('Not a good idea in {month}', { month: monthName })}
          </Txt>
          {result.notSuggested.map((item) => (
            <View key={`${item.from.id}-${item.to.id}-${item.reason}`}>
              <Txt>
                {rangeText(t(item.from.name), t(item.to.name))}{' '}
                <Txt tone="red">{item.status === 'closed' ? 'is closed' : 'is risky'}</Txt>
              </Txt>
              <Txt size="small" tone="soft">
                {t('{reason}. This affects: {what}.', {
                  reason: t(item.reason),
                  what: item.labels.map(labelText).join(', '),
                })}
              </Txt>
            </View>
          ))}
        </View>
      )}
    </Page>
  );
}

/** "Night train to Goa" */
const legText = (way: string, place: string) =>
  t('{way} to {place}', { way: labelText(way), place: t(place) });

function RouteRow(props: { route: RankedRoute; query: TripQuery; delay: number }) {
  const { route, query, delay } = props;
  const { legs, totals, tags } = route;
  const way = legs.map(({ connection, to }) => legText(connection.label, to.name));
  const price = rangeText(formatRupees(totals.priceMin), formatRupees(totals.priceMax));
  const id = routeId(legs);
  const names = tags.map((tag) => t(tag));

  return (
    <Link href={{ pathname: '/route', params: { ...query, id } }} asChild>
      <Tap
        accessibilityRole="link"
        accessibilityLabel={[price, hoursText(totals.hours), ...way, ...names].join(', ')}
        style={styles.row}
      >
        <View style={styles.numbers}>
          <Txt size="title" weight="bold" style={styles.price}>
            {price}
          </Txt>
          <Txt style={styles.price}>{hoursText(totals.hours)}</Txt>
        </View>
        <RouteLine legs={legs} delay={delay} />
        <View style={styles.legs}>
          {legs.map(({ connection, to }) => (
            <View key={connection.id} style={styles.leg}>
              <Icon name={modeIcon(connection.mode)} size={20} tint={looks.paper.soft} />
              <Txt style={styles.legText}>{legText(connection.label, to.name)}</Txt>
            </View>
          ))}
        </View>
        {tags.length > 0 && (
          <Txt size="small" weight="semibold" tone="accent">
            {names.join(', ')}
          </Txt>
        )}
      </Tap>
    </Link>
  );
}

const styles = StyleSheet.create({
  message: { marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cell: { width: '47%' },
  legs: { gap: 4 },
  leg: { flexDirection: 'row', gap: 10 },
  legText: { flexShrink: 1 },
  row: { paddingVertical: 24, gap: 8, borderBottomWidth: 1, borderBottomColor: looks.paper.line },
  numbers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  price: { fontVariant: ['tabular-nums'] },
  note: { marginTop: 20 },
  closed: { marginTop: 36, gap: 16 },
});
