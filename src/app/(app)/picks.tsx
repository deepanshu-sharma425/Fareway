import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { EstimateNote } from '@/components/EstimateNote';
import { Page } from '@/components/Page';
import { PlaceCard, PlaceGrid } from '@/components/PlaceCard';
import { TextLink } from '@/components/TextLink';
import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { getNetwork } from '@/data/network';
import { searchBudget } from '@/engine/budget';
import type { BudgetTrip } from '@/engine/budget';
import { formatRupees } from '@/engine/prosCons';
import { ApiError } from '@/lib/api';
import {
  MAX_SUGGESTIONS,
  needsText,
  planParams,
  planText,
  readPlan,
  toSearch,
  WISH_MAX_LENGTH,
} from '@/lib/plan';
import type { Suggestion } from '@/lib/plan';
import { hasServer } from '@/lib/server';
import { toChoice } from '@/lib/suggest';
import { countText, MONTH_NAMES } from '@/lib/trip';
import { useSession } from '@/session/SessionProvider';

interface Answer {
  picks: readonly Suggestion[];
  /** Why the AI did not pick. */
  problem?: string;
}

function problemText(error: unknown): string {
  const status = error instanceof ApiError ? error.status : null;
  if (status === 0) return 'There is no connection to the AI.';
  if (status === 429) return 'You asked the AI many times this hour. Try it again later.';
  return 'The AI is busy.';
}

/** The AI picks from the places that fit. Without the AI, the best of the app's own list. */
function usePicks(trips: readonly BudgetTrip[], body: Record<string, unknown>) {
  const { request } = useSession();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const isAsking = hasServer && trips.length > 0;
  const text = JSON.stringify(body);

  useEffect(() => {
    if (!isAsking) return;
    let isCurrent = true;
    request<Answer>('/api/suggest', { body: JSON.parse(text) }).then(
      ({ picks }) => isCurrent && setAnswer({ picks }),
      (error: unknown) => isCurrent && setAnswer({ picks: [], problem: problemText(error) }),
    );
    return () => {
      isCurrent = false;
    };
  }, [isAsking, request, text]);

  if (isAsking && !answer) return null;

  const named = (answer?.picks ?? []).flatMap(({ place, why }) => {
    const trip = trips.find((item) => item.place.id === place);
    return trip ? [{ trip, why }] : [];
  });
  const rest = trips
    .filter((trip) => !named.some((pick) => pick.trip === trip))
    .map((trip) => ({ trip, why: '' }));
  return {
    isFromAi: named.length > 0,
    problem: answer?.problem,
    picks: [...named, ...rest].slice(0, MAX_SUGGESTIONS),
  };
}

export default function Picks() {
  const params = useLocalSearchParams();
  const [plan] = useState(() => readPlan(params));
  const wish = typeof params.wish === 'string' ? params.wish.slice(0, WISH_MAX_LENGTH) : '';
  const { trips, closest } = useMemo(
    () => searchBudget(getNetwork(plan.from), toSearch(plan)),
    [plan],
  );
  const result = usePicks(trips, { ...planParams(plan), wish, trips: trips.map(toChoice) });
  const monthName = MONTH_NAMES[plan.month - 1];

  return (
    <Page
      title={trips.length > 0 ? titleFor(trips.length) : 'Nothing fits yet'}
      subtitle={`${planText(plan)}, in ${monthName}, for ${formatRupees(plan.budget)} each`}
    >
      {!result && (
        <View accessibilityLiveRegion="polite" style={styles.asking}>
          <Txt>AI is choosing from {countText(trips.length, 'place')} that you can afford</Txt>
          <TravelLine active={false} busy />
        </View>
      )}

      {result && trips.length > 0 && (
        <>
          <Animated.View entering={FadeIn.duration(300)}>
            <Txt style={styles.from}>{sourceText(result, trips.length)}</Txt>
          </Animated.View>
          <PlaceGrid>
            {result.picks.map(({ trip, why }, index) => (
              <PlaceCard
                key={trip.place.id}
                trip={trip}
                plan={plan}
                index={index}
                text={why || trip.place.about}
                tag={index === 0 && result.picks.length > 1 ? 'Best match' : undefined}
              />
            ))}
          </PlaceGrid>
        </>
      )}

      {trips.length === 0 &&
        (closest ? (
          <>
            <Txt style={styles.from}>
              {closest.place.name} is the closest, but it needs {needsText(closest)}.
            </Txt>
            <PlaceGrid>
              <PlaceCard trip={closest} plan={plan} index={0} text={closest.place.about} />
            </PlaceGrid>
          </>
        ) : (
          <Txt style={styles.from}>No place of this kind is open in {monthName}.</Txt>
        ))}

      {result && (
        <View style={styles.note}>
          <EstimateNote from={plan.from} />
        </View>
      )}
      {result && (
        <View style={styles.links}>
          {trips.length > MAX_SUGGESTIONS && (
            <TextLink href={{ pathname: '/explore', params: planParams(plan) }}>
              See all {trips.length} places that fit
            </TextLink>
          )}
          <TextLink href="/">Start again</TextLink>
        </View>
      )}
    </Page>
  );
}

const titleFor = (count: number) =>
  count === 1 ? 'Your best trip' : `Your ${Math.min(count, MAX_SUGGESTIONS)} best trips`;

function sourceText(result: { isFromAi: boolean; problem?: string }, count: number): string {
  if (count <= 1) return 'This is the only place that fits your days and budget.';
  const places = countText(count, 'place');
  if (result.isFromAi) return `AI picked these from ${places} that fit your days and budget.`;
  const own = `So the app picked from ${places} that fit: places in season first, then the most time there.`;
  return result.problem
    ? `${result.problem} ${own}`
    : `Picked from ${places} that fit your days and budget: places in season first, then the most time there.`;
}

const styles = StyleSheet.create({
  asking: { gap: 20, marginTop: 8 },
  from: { marginBottom: 20 },
  note: { marginTop: 32 },
  links: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 },
});
