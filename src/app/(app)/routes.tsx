import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { Page } from '@/components/Page';
import { Tabs } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { RouteLine } from '@/components/Track';
import { Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { formatRupees } from '@/engine/prosCons';
import { findPlace, searchTrip } from '@/engine/searchTrip';
import type { Filter, RankedRoute, TripQuery } from '@/engine/types';
import { hoursText, MONTH_NAMES, peopleText, readChoice, readTrip, routeId } from '@/lib/trip';
import { color, ease } from '@/theme';

const FILTERS: { value: Filter; name: string }[] = [
  { value: 'mix', name: 'Best mix' },
  { value: 'price', name: 'Price' },
  { value: 'comfort', name: 'Comfort' },
];

export default function Routes() {
  const params = useLocalSearchParams();
  const { from, to, month, travellers } = readTrip(params);
  const [filter, setFilter] = useState<Filter>(() =>
    readChoice<Filter>(params.filter, ['mix', 'price', 'comfort'], 'mix'),
  );
  const query = useMemo(() => ({ from, to, month, travellers }), [from, to, month, travellers]);
  const result = useMemo(() => searchTrip(network, query), [query]);
  const routes = result.top[filter];
  const monthName = MONTH_NAMES[month - 1];

  return (
    <Page
      title={`${findPlace(network, from).name} to ${findPlace(network, to).name}`}
      subtitle={`${monthName}, ${peopleText(travellers)}`}
    >
      {result.trainMessage && <Txt style={styles.message}>{result.trainMessage}</Txt>}
      {routes.length > 0 && <Tabs tabs={FILTERS} selected={filter} onSelect={setFilter} />}
      {routes.map((route, index) => (
        <Animated.View
          key={routeId(route.legs)}
          entering={FadeInDown.duration(420)
            .delay(index * 70)
            .easing(ease)}
          layout={LinearTransition.duration(420).easing(ease)}
        >
          <RouteRow route={route} query={query} delay={index * 70} />
        </Animated.View>
      ))}
      {routes.length === 0 && (
        <Txt size="title">No route is open in {monthName}. Try another month.</Txt>
      )}

      {result.notSuggested.length > 0 && (
        <View style={styles.closed}>
          <Txt accessibilityRole="header" weight="semibold">
            Not a good idea in {monthName}
          </Txt>
          {result.notSuggested.map((item) => (
            <View key={`${item.from.id}-${item.to.id}-${item.reason}`}>
              <Txt>
                {item.from.name} to {item.to.name}{' '}
                <Txt tone="red">{item.status === 'closed' ? 'is closed' : 'is risky'}</Txt>
              </Txt>
              <Txt size="small" tone="soft">
                {item.reason}. This affects: {item.labels.join(', ')}.
              </Txt>
            </View>
          ))}
        </View>
      )}
    </Page>
  );
}

function RouteRow(props: { route: RankedRoute; query: TripQuery; delay: number }) {
  const { route, query, delay } = props;
  const { legs, totals, tags } = route;
  const way = legs.map(({ connection, to }) => `${connection.label} to ${to.name}`);
  const price = `${formatRupees(totals.priceMin)} to ${formatRupees(totals.priceMax)}`;
  const id = routeId(legs);

  return (
    <Link href={{ pathname: '/route', params: { ...query, id } }} asChild>
      <Tap
        accessibilityRole="link"
        accessibilityLabel={[price, hoursText(totals.hours), ...way, ...tags].join(', ')}
        style={styles.row}
      >
        <View style={styles.numbers}>
          <Txt size="title" weight="medium" style={styles.price}>
            {price}
          </Txt>
          <Txt style={styles.price}>{hoursText(totals.hours)}</Txt>
        </View>
        <RouteLine legs={legs} delay={delay} />
        <View>
          {way.map((leg) => (
            <Txt key={leg}>{leg}</Txt>
          ))}
        </View>
        {tags.length > 0 && (
          <Txt size="small" weight="medium" tone="green">
            {tags.join(', ')}
          </Txt>
        )}
      </Tap>
    </Link>
  );
}

const styles = StyleSheet.create({
  message: { marginBottom: 12 },
  row: { paddingVertical: 24, gap: 8, borderBottomWidth: 1, borderBottomColor: color.line },
  numbers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  price: { fontVariant: ['tabular-nums'] },
  closed: { marginTop: 36, gap: 16 },
});
