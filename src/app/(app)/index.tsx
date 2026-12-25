import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AccountSheet } from '@/components/AccountSheet';
import { AskBar } from '@/components/AskBar';
import { Button } from '@/components/Button';
import { Options } from '@/components/Options';
import { Road } from '@/components/Road';
import { MAP_RATIO, RouteMap } from '@/components/RouteMap';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { Sheet } from '@/components/Sheet';
import { SplitLayout } from '@/components/SplitLayout';
import { Tap } from '@/components/Tap';
import {
  FromBlank,
  MonthBlank,
  PeopleBlank,
  START_QUESTION,
  starts,
} from '@/components/TripBlanks';
import { textStyle, Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { formatRupees } from '@/engine/prosCons';
import { searchTrip } from '@/engine/searchTrip';
import type { Filter, TripQuery } from '@/engine/types';
import type { AskSearch } from '@/lib/ask';
import { hasServer } from '@/lib/server';
import { setStart, useStart } from '@/lib/start';
import { countText, DESTINATIONS, MONTH_NAMES, stopsOf, thisMonth } from '@/lib/trip';
import { useSession } from '@/session/SessionProvider';
import { GUTTER } from '@/theme';

const destinations = DESTINATIONS.map(({ id, name, state, entry }) => ({
  value: id,
  name: entry && state !== name ? `${name}, ${state}` : name,
  inSentence: name,
}));

/** The map needs a route, so until there is a starting city the board shows an empty road. */
const ROAD_HEIGHT = 116;

/** The first search is a place that is at its best this month. */
function firstTrip(): Omit<TripQuery, 'from'> {
  const month = thisMonth();
  const inSeason = DESTINATIONS.find(({ bestMonths }) => bestMonths.includes(month));
  return { to: (inSeason ?? DESTINATIONS[0]).id, month, travellers: 1 };
}

export default function Home() {
  const from = useStart();
  const [trip, setTrip] = useState(firstTrip);
  const change = (part: Partial<typeof trip>) => setTrip((old) => ({ ...old, ...part }));
  /** Waits for the starting city, and then goes on. */
  const [waiting, setWaiting] = useState<((from: string) => void) | null>(null);
  const { width, height } = useWindowDimensions();

  const withStart = (next: (from: string) => void) => (from ? next(from) : setWaiting(() => next));

  const result = useMemo(
    () => (from ? searchTrip(network, { from, ...trip }) : null),
    [from, trip],
  );
  const best = result?.top.mix[0];
  // The first route has the lowest average, but another one can start at a lower price.
  const lowestPrice = Math.min(...(result?.top.price ?? []).map(({ totals }) => totals.priceMin));
  const stops = useMemo(() => stopsOf(best?.legs ?? []), [best]);

  const openTrip = (query: TripQuery, filter: Filter = 'mix') =>
    router.push({ pathname: '/routes', params: { ...query, filter } });

  function openAnswer(answer: AskSearch) {
    if (answer.from) setStart(answer.from);
    const shared = {
      month: answer.month ?? trip.month,
      travellers: answer.travellers ?? trip.travellers,
    };
    change({ ...shared, ...(answer.kind === 'trip' && { to: answer.to }) });

    const open = (start: string) => {
      if (answer.kind === 'trip') {
        openTrip({ ...shared, from: start, to: answer.to }, answer.filter ?? 'mix');
        return;
      }
      const { budget, days, tag, area } = answer;
      router.push({
        pathname: '/explore',
        params: {
          ...shared,
          from: start,
          ...(budget !== null && { budget }),
          ...(days !== null && { days }),
          ...(tag !== null && { tag }),
          ...(area !== null && { area }),
        },
      });
    };
    if (answer.from) open(answer.from);
    else withStart(open);
  }

  return (
    <SplitLayout
      header={<Header />}
      board={
        from ? (
          <View style={styles.map}>
            <RouteMap stops={stops} />
          </View>
        ) : (
          <View style={styles.road}>
            <Road />
          </View>
        )
      }
      // On a short phone the main button would be below the edge of the screen.
      boardHeight={
        from ? Math.min(height * (height < 700 ? 0.28 : 0.35), width / MAP_RATIO) : ROAD_HEIGHT
      }
    >
      <View style={styles.form}>
        <Sentence>
          <Words>From</Words>
          <FromBlank selected={from} onSelect={setStart} />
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
          {!from
            ? 'Pick your city to see routes and prices'
            : best
              ? `${countText(result.routeCount, 'route')}, from ${formatRupees(lowestPrice)} per person`
              : `No route is open in ${MONTH_NAMES[trip.month - 1]}`}
        </Txt>
        <View style={styles.buttons}>
          <Button
            label="Compare routes"
            onPress={() => withStart((start) => openTrip({ ...trip, from: start }))}
          />
          <Button
            quiet
            label="Help me choose a place"
            onPress={() =>
              router.navigate({
                pathname: '/plan',
                params: { month: trip.month, travellers: trip.travellers },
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
      </View>
      <Sheet open={waiting !== null} title={START_QUESTION} onClose={() => setWaiting(null)}>
        <Options
          label={START_QUESTION}
          options={starts}
          selected={undefined}
          onSelect={(start) => {
            setStart(start);
            setWaiting(null);
            waiting?.(start);
          }}
        />
      </Sheet>
    </SplitLayout>
  );
}

function Header() {
  return (
    <View style={styles.header}>
      <Txt weight="semibold" tone="paper" style={styles.brand}>
        Fareway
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
        <Txt tone="paper" numberOfLines={1}>
          {user?.name}
        </Txt>
      </Tap>
      <AccountSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24 },
  brand: { fontSize: 20, lineHeight: 48 },
  account: { height: 48, flexShrink: 1, justifyContent: 'center' },
  map: { flex: 1, paddingHorizontal: GUTTER, paddingBottom: 12 },
  road: { flex: 1, justifyContent: 'flex-end', paddingBottom: 20 },
  form: { gap: 20 },
  buttons: { gap: 12 },
  more: { marginTop: 12, gap: 8 },
});

const linkStyle = [
  textStyle({ weight: 'medium', tone: 'green' }),
  { alignSelf: 'flex-start' as const, paddingVertical: 12 },
];
