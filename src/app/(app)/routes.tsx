import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { Chips } from '@/components/Chip';
import { EstimateNote } from '@/components/EstimateNote';
import { Icon, modeIcon } from '@/components/Icon';
import { Page } from '@/components/Page';
import { PlaceChip } from '@/components/PlaceChip';
import { FromChip, MonthChip, PeopleChip } from '@/components/PlanChips';
import { Segments } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { Txt } from '@/components/Txt';
import { findCity, getNetwork } from '@/data/network';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import { formatRupees } from '@/engine/prosCons';
import { findPlace, searchTrip } from '@/engine/searchTrip';
import type { Filter, RankedRoute, TripQuery } from '@/engine/types';
import { t } from '@/i18n';
import { useChangedStart } from '@/lib/start';
import {
  hoursText,
  labelText,
  MONTH_NAMES,
  priceText,
  rangeText,
  readChoice,
  readTrip,
  routeId,
} from '@/lib/trip';
import { color, ease, looks, radius, WIDE } from '@/theme';

const FILTERS: { value: Filter; name: string }[] = [
  { value: 'mix', name: 'Best mix' },
  { value: 'price', name: 'Price' },
  { value: 'comfort', name: 'Comfort' },
];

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
      detail: first && `${formatRupees(first.priceMin)}\n${hoursText(first.hours)}`,
    };
  });

  return (
    <Page
      title={rangeText(t(findCity(from)?.name ?? ''), t(findPlace(network, to).name))}
      subtitle={t('Prices are for each person, one way.')}
      photos={[PLACE_PHOTOS[to], ...SIGHTS[to].map(({ photo }) => photo)]}
      head={
        <Chips>
          <MonthChip selected={month} onSelect={(next) => change({ month: next })} />
          <PeopleChip selected={travellers} onSelect={(next) => change({ travellers: next })} />
          <PlaceChip from={from} selected={to} onSelect={(next) => change({ to: next })} />
          <FromChip city={from} />
        </Chips>
      }
    >
      {result.trainMessage && <Txt style={styles.message}>{result.trainMessage}</Txt>}
      {routes.length > 0 && (
        <Segments
          label={t('Which routes first?')}
          options={tabs}
          selected={filter}
          onSelect={setFilter}
        />
      )}
      <View style={[styles.routes, isWide && styles.grid]}>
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
            <View key={`${item.from.id}-${item.to.id}-${item.reason}`} style={styles.leg}>
              <Icon name="alert" tint={looks.paper.red} />
              <View style={styles.legText}>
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
  const price = priceText(totals.priceMin, totals.priceMax);
  const id = routeId(legs);
  const names = tags.map((tag) => t(tag));

  return (
    <Link href={{ pathname: '/route', params: { ...query, id } }} asChild>
      <Tap
        accessibilityRole="link"
        accessibilityLabel={[price, hoursText(totals.hours), ...way, ...names].join(', ')}
        style={styles.row}
      >
        {tags.length > 0 && (
          <View style={styles.tags}>
            {names.map((name) => (
              <View key={name} style={styles.tag}>
                <Txt size="small" weight="bold">
                  {name}
                </Txt>
              </View>
            ))}
          </View>
        )}
        <View style={styles.numbers}>
          <Txt size="title" weight="bold" style={styles.price}>
            {price}
          </Txt>
          <View style={styles.hours}>
            <Icon name="clock" size={18} tint={looks.paper.soft} />
            <Txt weight="semibold" style={styles.price}>
              {hoursText(totals.hours)}
            </Txt>
          </View>
        </View>
        <RouteLine legs={legs} delay={delay} />
        <View style={styles.legs}>
          {legs.map(({ connection, to }) => (
            <View key={connection.id} style={styles.leg}>
              <Icon name={modeIcon(connection.mode)} size={20} tint={looks.paper.accent} />
              <Txt style={styles.legText}>{legText(connection.label, to.name)}</Txt>
            </View>
          ))}
        </View>
      </Tap>
    </Link>
  );
}

const styles = StyleSheet.create({
  message: { marginBottom: 12 },
  routes: { marginTop: 16, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '49%', flexGrow: 1, maxWidth: '49.4%' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: radius.tag,
    backgroundColor: color.yellow,
  },
  legs: { gap: 6 },
  leg: { flexDirection: 'row', gap: 10 },
  legText: { flexShrink: 1 },
  row: {
    padding: 18,
    gap: 10,
    borderRadius: radius.photo,
    backgroundColor: looks.paper.surface,
  },
  numbers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  hours: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { fontVariant: ['tabular-nums'] },
  note: { marginTop: 20 },
  closed: { marginTop: 36, gap: 16 },
});
