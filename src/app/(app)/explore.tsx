import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EstimateNote } from '@/components/EstimateNote';
import { Page } from '@/components/Page';
import { KindIcon } from '@/components/KindIcon';
import { PlaceCard, PlaceGrid } from '@/components/PlaceCard';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { Tabs } from '@/components/Tabs';
import { FromBlank, MonthBlank, PeopleBlank } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { getNetwork } from '@/data/network';
import { searchBudget } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import type { Month } from '@/engine/types';
import { AREAS, BUDGETS, DAYS, KINDS, needsText, readPlan, toSearch, withValue } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { useChangedStart } from '@/lib/start';
import { countText } from '@/lib/trip';

type Order = 'season' | 'price' | 'time';
const ORDERS = [
  { value: 'season', name: 'Best season first' },
  { value: 'price', name: 'Lowest price first' },
  { value: 'time', name: 'Shortest way first' },
] as const;

/** The engine already sorts by season. */
const COMPARE: Record<Order, (a: BudgetTrip, b: BudgetTrip) => number> = {
  season: () => 0,
  price: (a, b) => a.cost - b.cost,
  time: (a, b) => a.travelHours - b.travelHours,
};

const kinds = [...KINDS.slice(-1), ...KINDS.slice(0, -1)].map(({ value, name }) => ({
  value,
  name,
  icon: <KindIcon kind={value} />,
}));

export default function Explore() {
  const params = useLocalSearchParams();
  const [answers, setAnswers] = useState(() => readPlan(params));
  const from = useChangedStart(answers.from);
  const plan = useMemo(() => ({ ...answers, from }), [answers, from]);
  const change = (part: Partial<Plan>) => setAnswers((old) => ({ ...old, ...part }));

  const { trips, closest } = useMemo(
    () => searchBudget(getNetwork(plan.from), toSearch(plan)),
    [plan],
  );
  const [order, setOrder] = useState<Order>('season');
  const sorted = useMemo(() => [...trips].sort(COMPARE[order]), [trips, order]);

  return (
    <Page
      head={
        <Sentence>
          <Words>With</Words>
          <Blank
            title="How much can each person spend?"
            columns={2}
            options={withValue(BUDGETS[plan.area ?? 'both'], plan.budget).map((value) => ({
              value,
              name: formatRupees(value),
            }))}
            selected={plan.budget}
            onSelect={(budget) => change({ budget })}
          />
          <Words>{plan.travellers > 1 ? 'each for' : 'for'}</Words>
          <Blank
            title="How many days?"
            columns={3}
            options={withValue(DAYS, plan.days).map((value) => ({
              value,
              name: String(value),
              inSentence: countText(value, 'day'),
            }))}
            selected={plan.days}
            onSelect={(days) => change({ days })}
          />
          <Blank
            title="India or another country?"
            options={AREAS}
            selected={plan.area}
            onSelect={(area) => change({ area })}
          />
          <Words>from</Words>
          <FromBlank city={plan.from} />
          <Words>in</Words>
          <MonthBlank selected={plan.month} onSelect={(month: Month) => change({ month })} />
          <Words>for</Words>
          <PeopleBlank
            selected={plan.travellers}
            onSelect={(travellers) => change({ travellers })}
          />
        </Sentence>
      }
    >
      <Tabs tabs={kinds} selected={plan.tag} onSelect={(tag) => change({ tag })} />
      <View style={styles.count}>
        {trips.length > 1 ? (
          <Sentence>
            <Words size="title">{`${countText(trips.length, 'place')} in your budget,`}</Words>
            <Blank
              size="title"
              title="Which places first?"
              options={ORDERS.map((item) => ({ ...item, inSentence: item.name.toLowerCase() }))}
              selected={order}
              onSelect={setOrder}
            />
          </Sentence>
        ) : (
          <Txt size="title">{countOf(trips.length, closest)}</Txt>
        )}
      </View>
      <PlaceGrid>
        {(closest ? [closest] : sorted).map((trip, index) => (
          <PlaceCard
            key={trip.place.id}
            trip={trip}
            plan={plan}
            index={index}
            text={trip.place.about}
          />
        ))}
      </PlaceGrid>
      <View style={styles.note}>
        <EstimateNote from={plan.from} />
      </View>
    </Page>
  );
}

function countOf(count: number, closest: BudgetTrip | null): string {
  if (count > 0) return `${countText(count, 'place')} in your budget`;
  if (!closest) return 'No place is open this month. Try another month.';
  return `Nothing fits. ${closest.place.name} is the closest, but it needs ${needsText(closest)}.`;
}

const styles = StyleSheet.create({
  note: { marginTop: 32 },
  count: { marginVertical: 24 },
});
