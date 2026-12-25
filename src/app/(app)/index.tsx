import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AccountSheet } from '@/components/AccountSheet';
import { AskBar } from '@/components/AskBar';
import { Button } from '@/components/Button';
import { MapLayout } from '@/components/MapLayout';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { Tap } from '@/components/Tap';
import { FromBlank, MonthBlank, PeopleBlank } from '@/components/TripBlanks';
import { textStyle, Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { formatRupees } from '@/engine/prosCons';
import { findPlace, searchTrip } from '@/engine/searchTrip';
import type { Filter, TripQuery } from '@/engine/types';
import type { AskSearch } from '@/lib/ask';
import { hasServer } from '@/lib/server';
import { countText, DESTINATIONS, MONTH_NAMES, STARTS, stopsOf, thisMonth } from '@/lib/trip';
import { useSession } from '@/session/SessionProvider';
import { ease } from '@/theme';

const destinations = DESTINATIONS.map(({ id, name, state, entry }) => ({
  value: id,
  name: entry && state !== name ? `${name}, ${state}` : name,
  inSentence: name,
}));

/** The first search is a place that is at its best this month. */
function firstTrip(): TripQuery {
  const month = thisMonth();
  const inSeason = DESTINATIONS.find(({ bestMonths }) => bestMonths.includes(month));
  return { from: STARTS[0].id, to: (inSeason ?? DESTINATIONS[0]).id, month, travellers: 1 };
}

export default function Home() {
  const [trip, setTrip] = useState(firstTrip);
  const change = (part: Partial<TripQuery>) => setTrip((old) => ({ ...old, ...part }));

  const result = useMemo(() => searchTrip(network, trip), [trip]);
  const best = result.top.mix[0];
  // The first route has the lowest average, but another one can start at a lower price.
  const lowestPrice = Math.min(...result.top.price.map(({ totals }) => totals.priceMin));
  const stops = best
    ? stopsOf(best.legs)
    : [findPlace(network, trip.from), findPlace(network, trip.to)].slice(0, 1);

  const openTrip = (query: TripQuery, filter: Filter = 'mix') =>
    router.push({ pathname: '/routes', params: { ...query, filter } });

  function openAnswer(answer: AskSearch) {
    const shared = {
      from: answer.from ?? trip.from,
      month: answer.month ?? trip.month,
      travellers: answer.travellers ?? trip.travellers,
    };
    if (answer.kind === 'trip') {
      const query = { ...shared, to: answer.to };
      setTrip(query);
      openTrip(query, answer.filter ?? 'mix');
      return;
    }
    change(shared);
    const { budget, days, tag, area } = answer;
    router.push({
      pathname: '/explore',
      params: {
        ...shared,
        ...(budget !== null && { budget }),
        ...(days !== null && { days }),
        ...(tag !== null && { tag }),
        ...(area !== null && { area }),
      },
    });
  }

  return (
    <MapLayout stops={stops} mapShare={0.36} header={<Header />}>
      <Animated.View entering={FadeInDown.duration(500).easing(ease)} style={styles.form}>
        <Sentence>
          <Words>From</Words>
          <FromBlank selected={trip.from} onSelect={(from) => change({ from })} />
          <Words>to</Words>
          <Blank
            title="Where do you want to go?"
            options={destinations}
            selected={trip.to}
            onSelect={(to) => change({ to })}
          />
          <Words>in</Words>
          <MonthBlank selected={trip.month} onSelect={(month) => change({ month })} />
          <Words>for</Words>
          <PeopleBlank selected={trip.travellers} onSelect={(n) => change({ travellers: n })} />
        </Sentence>

        <Txt tone="soft">
          {best
            ? `${countText(result.routeCount, 'route')}, from ${formatRupees(lowestPrice)} per person`
            : `No route is open in ${MONTH_NAMES[trip.month - 1]}`}
        </Txt>
        <View style={styles.buttons}>
          <Button label="Compare routes" onPress={() => openTrip(trip)} />
          <Button
            quiet
            label="Help me choose a place"
            onPress={() =>
              router.navigate({
                pathname: '/plan',
                params: { from: trip.from, month: trip.month, travellers: trip.travellers },
              })
            }
          />
        </View>

        {hasServer && (
          <View style={styles.more}>
            <AskBar onUnderstood={openAnswer} />
            <Link href="/saved" style={linkStyle}>
              Saved trips
            </Link>
          </View>
        )}
      </Animated.View>
    </MapLayout>
  );
}

function Header() {
  return (
    <View style={styles.header}>
      <Txt weight="semibold" style={styles.brand}>
        Raasta
      </Txt>
      {hasServer && <Account />}
    </View>
  );
}

function Account() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tap onPress={() => setOpen(true)} accessibilityLabel="Your account" style={styles.account}>
        <Txt tone="soft" numberOfLines={1}>
          {user?.name}
        </Txt>
      </Tap>
      <AccountSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24 },
  brand: { fontSize: 18, lineHeight: 48 },
  account: { height: 48, flexShrink: 1, justifyContent: 'center' },
  form: { gap: 20 },
  buttons: { gap: 12 },
  more: { marginTop: 12, gap: 8 },
});

const linkStyle = [
  textStyle({ weight: 'medium', tone: 'green' }),
  { alignSelf: 'flex-start' as const, paddingVertical: 12 },
];
