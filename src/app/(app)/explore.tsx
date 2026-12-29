import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { ChoiceChip } from '@/components/Chip';
import { EstimateNote } from '@/components/EstimateNote';
import { KindIcon } from '@/components/KindIcon';
import { Page } from '@/components/Page';
import { PlaceCard, PlaceGrid } from '@/components/PlaceCard';
import { PlanChips } from '@/components/PlanChips';
import { Tabs } from '@/components/Tabs';
import { Txt } from '@/components/Txt';
import type { BudgetTrip } from '@/engine/budget';
import { summaryOf } from '@/engine/reasons';
import type { Interest } from '@/engine/types';
import { t } from '@/i18n';
import { findMatches } from '@/lib/matches';
import { LIKES, needsText, readPlan } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { useChangedStart } from '@/lib/start';
import { countText } from '@/lib/trip';
import { color } from '@/theme';

type Order = 'match' | 'price' | 'time';
const ORDERS = [
  { value: 'match', name: 'Best match first', inSentence: 'Best match', icon: 'heart' },
  { value: 'price', name: 'Lowest price first', inSentence: 'Lowest price', icon: 'wallet' },
  { value: 'time', name: 'Shortest way first', inSentence: 'Shortest way', icon: 'clock' },
] as const;

/** They come from the engine with the best match first. */
const COMPARE: Record<Order, (a: BudgetTrip, b: BudgetTrip) => number> = {
  match: () => 0,
  price: (a, b) => a.cost - b.cost,
  time: (a, b) => a.travelHours - b.travelHours,
};

/** A phone is slow with a hundred photos at once, and few people read that far. */
const STEP = 24;

/** own is everything that the person told us before. */
type Kind = Interest | 'any' | 'own';
const tabs = [
  { value: 'own', name: 'Your wishes' },
  { value: 'any', name: 'Anything' },
  ...LIKES,
].map(({ value, name }) => ({
  value: value as Kind,
  name,
  icon: (isOn: boolean) => (
    <KindIcon kind={value as Kind} size={24} tint={isOn ? color.white : undefined} />
  ),
}));

export default function Explore() {
  const params = useLocalSearchParams();
  const [answers, setAnswers] = useState(() => readPlan(params));
  const from = useChangedStart(answers.from);
  const { likes, wish } = answers;
  const hasOwn = likes.length > 1 || wish !== '';
  const [kind, setKind] = useState<Kind>(hasOwn ? 'own' : (likes[0] ?? 'any'));
  const plan = useMemo<Plan>(
    () => ({
      ...answers,
      from,
      ...(kind !== 'own' && { likes: kind === 'any' ? [] : [kind], wish: '' }),
    }),
    [answers, from, kind],
  );

  const { ranked, closest, wishes } = useMemo(() => findMatches(plan), [plan]);
  const [order, setOrder] = useState<Order>('match');
  const trips = useMemo(() => ranked.map(({ trip }) => trip).sort(COMPARE[order]), [ranked, order]);
  const [limit, setLimit] = useState(STEP);
  const shown = closest ? [closest] : trips.slice(0, limit);
  const hidden = trips.length - limit;

  return (
    <Page
      title={t('Places in budget')}
      head={
        <PlanChips
          hideLikes
          plan={plan}
          onChange={(part) => setAnswers((old) => ({ ...old, ...part }))}
        />
      }
    >
      <Tabs tabs={hasOwn ? tabs : tabs.slice(1)} selected={kind} onSelect={setKind} />
      <View style={styles.count}>
        <Txt accessibilityLiveRegion="polite" weight="bold" style={styles.countText}>
          {countOf(trips.length, closest)}
        </Txt>
        {trips.length > 1 && (
          <ChoiceChip
            title="Which places first?"
            options={ORDERS}
            selected={order}
            onSelect={setOrder}
          />
        )}
      </View>
      <PlaceGrid>
        {shown.map((trip, index) => (
          <PlaceCard
            key={trip.place.id}
            trip={trip}
            plan={plan}
            index={index}
            compact
            text={summaryOf(trip, wishes, plan.month)}
          />
        ))}
      </PlaceGrid>
      {hidden > 0 && (
        <View style={styles.more}>
          <Button
            quiet
            label={t('Show {count} more', { count: Math.min(STEP, hidden) })}
            onPress={() => setLimit(limit + STEP)}
          />
        </View>
      )}
      <View style={styles.note}>
        <EstimateNote legs={shown.flatMap(({ there, back }) => [...there.legs, ...back.legs])} />
      </View>
    </Page>
  );
}

function countOf(count: number, closest: BudgetTrip | null): string {
  if (count > 0) return t('{places} in your budget', { places: countText(count, 'place') });
  if (!closest) return 'No place like this is open this month. Try another month.';
  return t('Nothing fits. {place} is the closest, but it needs {what}.', {
    place: t(closest.place.name),
    what: needsText(closest),
  });
}

const styles = StyleSheet.create({
  more: { marginTop: 40 },
  note: { marginTop: 32 },
  count: {
    marginVertical: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  countText: { flexShrink: 1 },
});
