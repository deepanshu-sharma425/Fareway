import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { Page } from '@/components/Page';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { Tap } from '@/components/Tap';
import { FromBlank, MonthBlank, PeopleBlank } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { searchBudget } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import type { Month, PlaceTag } from '@/engine/types';
import { countText, readChoice, readNumber, readTrip } from '@/lib/trip';
import { color, ease } from '@/theme';

const BUDGETS = [3000, 5000, 8000, 10000, 15000, 20000, 30000, 50000];
const DAYS = [2, 3, 4, 5, 6, 7, 10, 14];
const TAGS = [
  { value: null, name: 'Anywhere', inSentence: 'anywhere' },
  { value: 'mountain', name: 'Mountains', inSentence: 'to the mountains' },
  { value: 'heritage', name: 'Forts and old cities', inSentence: 'to old cities' },
  { value: 'spiritual', name: 'Spiritual places', inSentence: 'to spiritual places' },
  { value: 'weekend', name: 'Short trips', inSentence: 'somewhere close' },
] as const;

/** A budget from the AI, like ₹7,500, gets its own place in the list. */
const withValue = (values: readonly number[], value: number) =>
  [...new Set([...values, value])].sort((a, b) => a - b);

export default function Explore() {
  const params = useLocalSearchParams();
  const [query, setQuery] = useState(() => {
    const { from, month, travellers } = readTrip(params);
    const tag = readChoice(params.tag, ['mountain', 'heritage', 'spiritual', 'weekend', ''], '');
    return {
      from,
      month,
      travellers,
      budget: readNumber(params.budget, 500, 500_000, 10000),
      days: readNumber(params.days, 1, 30, 5),
      tag: (tag || null) as PlaceTag | null,
    };
  });
  const change = (part: Partial<typeof query>) => setQuery((old) => ({ ...old, ...part }));

  const { trips, closest } = useMemo(
    () => searchBudget(network, { ...query, tag: query.tag ?? undefined }),
    [query],
  );

  return (
    <Page>
      <View style={styles.sentence}>
        <Sentence>
          <Words>With</Words>
          <Blank
            title="How much can each person spend?"
            columns={2}
            options={withValue(BUDGETS, query.budget).map((value) => ({
              value,
              name: formatRupees(value),
            }))}
            selected={query.budget}
            onSelect={(budget) => change({ budget })}
          />
          <Words>{query.travellers > 1 ? 'each and' : 'and'}</Words>
          <Blank
            title="How many days?"
            columns={3}
            options={withValue(DAYS, query.days).map((value) => ({
              value,
              name: String(value),
              inSentence: countText(value, 'day'),
            }))}
            selected={query.days}
            onSelect={(days) => change({ days })}
          />
          <Words>go</Words>
          <Blank
            title="What kind of place?"
            options={TAGS}
            selected={query.tag}
            onSelect={(tag) => change({ tag })}
          />
          <Words>from</Words>
          <FromBlank selected={query.from} onSelect={(from) => change({ from })} />
          <Words>in</Words>
          <MonthBlank selected={query.month} onSelect={(month: Month) => change({ month })} />
          <Words>for</Words>
          <PeopleBlank
            selected={query.travellers}
            onSelect={(travellers) => change({ travellers })}
          />
        </Sentence>
      </View>

      <Txt tone="soft" style={styles.count}>
        {trips.length > 0
          ? `${countText(trips.length, 'place')} in your budget, with travel, stay and food`
          : closest
            ? `Nothing fits. ${closest.place.name} is the closest, but it needs ${needs(closest)}.`
            : 'No place is open this month. Try another month.'}
      </Txt>
      {(closest ? [closest] : trips).map((trip, index) => (
        <Animated.View
          key={trip.place.id}
          entering={FadeInDown.duration(420)
            .delay(index * 50)
            .easing(ease)}
          layout={LinearTransition.duration(420).easing(ease)}
        >
          <PlaceRow trip={trip} query={query} />
        </Animated.View>
      ))}
    </Page>
  );
}

const needs = (trip: { overBudget: boolean; tooShort: boolean }) =>
  [trip.overBudget && 'more money', trip.tooShort && 'more days'].filter(Boolean).join(' and ');

function PlaceRow(props: {
  trip: BudgetTrip;
  query: { from: string; month: Month; travellers: number };
}) {
  const { place, cost, moneyLeft, daysThere } = props.trip;
  const { from, month, travellers } = props.query;
  const left =
    moneyLeft >= 0 ? `${formatRupees(moneyLeft)} left` : `${formatRupees(-moneyLeft)} over`;
  const days = Math.max(0, Math.round(daysThere * 10) / 10);

  return (
    <Link href={{ pathname: '/routes', params: { from, to: place.id, month, travellers } }} asChild>
      <Tap
        accessibilityRole="link"
        accessibilityLabel={`${place.name}, ${formatRupees(cost)}, ${left}, ${days} days there`}
        style={styles.row}
      >
        <View style={styles.numbers}>
          <Txt size="title" weight="medium">
            {place.name}
          </Txt>
          <Txt size="title" style={styles.tabular}>
            {formatRupees(cost)}
          </Txt>
        </View>
        <View style={styles.numbers}>
          <Txt tone="soft">{countText(days, 'day')} there</Txt>
          <Txt tone={moneyLeft >= 0 ? 'green' : 'red'} style={styles.tabular}>
            {left}
          </Txt>
        </View>
        <Txt style={styles.about}>{place.about}</Txt>
      </Tap>
    </Link>
  );
}

const styles = StyleSheet.create({
  sentence: { marginTop: 8, marginBottom: 20 },
  count: { paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: color.line },
  row: { paddingVertical: 20, gap: 2, borderBottomWidth: 1, borderBottomColor: color.line },
  numbers: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  tabular: { fontVariant: ['tabular-nums'] },
  about: { marginTop: 6 },
});
