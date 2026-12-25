import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Page } from '@/components/Page';
import { PlaceRow } from '@/components/PlaceRow';
import { Blank, Sentence, Words } from '@/components/Sentence';
import { FromBlank, MonthBlank, PeopleBlank } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { network } from '@/data/network';
import { searchBudget } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import type { Month } from '@/engine/types';
import { AREAS, BUDGETS, DAYS, KINDS, needsText, readPlan, toSearch, withValue } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { countText } from '@/lib/trip';
import { color } from '@/theme';

export default function Explore() {
  const params = useLocalSearchParams();
  const [plan, setPlan] = useState(() => readPlan(params));
  const change = (part: Partial<Plan>) => setPlan((old) => ({ ...old, ...part }));

  const { trips, closest } = useMemo(() => searchBudget(network, toSearch(plan)), [plan]);

  return (
    <Page>
      <View style={styles.sentence}>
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
          <Words>{plan.travellers > 1 ? 'each and' : 'and'}</Words>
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
          <Words>go</Words>
          <Blank
            title="What kind of place?"
            options={KINDS}
            selected={plan.tag}
            onSelect={(tag) => change({ tag })}
          />
          <Blank
            title="India or another country?"
            options={AREAS}
            selected={plan.area}
            onSelect={(area) => change({ area })}
          />
          <Words>from</Words>
          <FromBlank selected={plan.from} onSelect={(from) => change({ from })} />
          <Words>in</Words>
          <MonthBlank selected={plan.month} onSelect={(month: Month) => change({ month })} />
          <Words>for</Words>
          <PeopleBlank
            selected={plan.travellers}
            onSelect={(travellers) => change({ travellers })}
          />
        </Sentence>
      </View>

      <Txt tone="soft" style={styles.count}>
        {trips.length > 0
          ? `${countText(trips.length, 'place')} in your budget, with travel, stay and food`
          : closest
            ? `Nothing fits. ${closest.place.name} is the closest, but it needs ${needsText(closest)}.`
            : 'No place is open this month. Try another month.'}
      </Txt>
      {(closest ? [closest] : trips).map((trip, index) => (
        <PlaceRow
          key={trip.place.id}
          trip={trip}
          plan={plan}
          index={index}
          text={trip.place.about}
        />
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  sentence: { marginTop: 8, marginBottom: 20 },
  count: { paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: color.line },
});
