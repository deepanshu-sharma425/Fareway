import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { EstimateNote } from '@/components/EstimateNote';
import { Page } from '@/components/Page';
import { Picture } from '@/components/Picture';
import { Icon } from '@/components/Icon';
import { PlaceCard, PlaceGrid } from '@/components/PlaceCard';
import { PlanChips } from '@/components/PlanChips';
import { Searching } from '@/components/Searching';
import { Tabs } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { TextLink } from '@/components/TextLink';
import { Txt } from '@/components/Txt';
import type { Match } from '@/engine/match';
import { gainText, labelPicks, listChanges, reorder } from '@/engine/pick';
import type { Change } from '@/engine/pick';
import { formatRupees } from '@/engine/prosCons';
import { summaryOf } from '@/engine/reasons';
import { isHindi, t } from '@/i18n';
import { ApiError, messageOf } from '@/lib/api';
import { findMatches, findOpenings } from '@/lib/matches';
import type { Opening } from '@/lib/matches';
import { MAX_SUGGESTIONS, needsText, planParams, readPlan } from '@/lib/plan';
import type { Plan, Suggestion } from '@/lib/plan';
import { hasServer } from '@/lib/server';
import { useChangedStart } from '@/lib/start';
import { listChoices } from '@/lib/suggest';
import { countText, listText, MONTH_NAMES } from '@/lib/trip';
import { understoodText } from '@/lib/wish';
import { useSession } from '@/session/SessionProvider';
import { PLACE_PHOTOS } from '@/data/photos';
import { ease, looks, radius } from '@/theme';

const CHANGE_NAMES: Record<Change, string> = {
  match: 'Best for you',
  cheaper: 'Cheaper',
  closer: 'Closer',
  warmer: 'Warmer',
  cooler: 'Cooler',
  lessKnown: 'Less known',
};

interface Answer {
  picks: readonly Suggestion[];
  /** Why the AI did not pick. */
  problem?: string;
}

function problemText(error: unknown): string {
  const status = error instanceof ApiError ? error.status : null;
  if (status === 0) return 'There is no connection to the AI, so the app picked these itself.';
  if (status === 429) return 'You asked the AI many times this hour, so the app picked these.';
  return 'The AI is busy, so the app picked these itself.';
}

/**
 * The AI chooses once for the first answers, and again when the person asks for it. Every change in
 * between shows the app's own ranking at once, because nobody wants to wait after each tap.
 */
function useAiPicks(plan: Plan, ranked: readonly Match[]) {
  const { request } = useSession();
  const key = JSON.stringify(planParams(plan));
  const [asked, setAsked] = useState(key);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const answer = answers[key];
  const isAsking = hasServer && ranked.length > 0 && asked === key && !answer;

  useEffect(() => {
    if (!isAsking) return;
    let isCurrent = true;
    const keep = (value: Answer) =>
      isCurrent && setAnswers((known) => ({ ...known, [key]: value }));
    const trips = listChoices(ranked, plan.wish);
    request<Answer>('/api/suggest', { body: { ...JSON.parse(key), trips } }).then(
      ({ picks }) => keep({ picks }),
      (error: unknown) => keep({ picks: [], problem: problemText(error) }),
    );
    return () => {
      isCurrent = false;
    };
  }, [isAsking, request, key, ranked, plan.wish]);

  return {
    answer,
    isAsking,
    ask: hasServer && asked !== key && !answer ? () => setAsked(key) : null,
  };
}

interface Pick {
  match: Match;
  /** From the AI. */
  why: string;
}

/** What the AI picked, or the best three of the app's own ranking. */
function choose(ranked: readonly Match[], answer: Answer | undefined, plan: Plan): Pick[] {
  const named = (answer?.picks ?? []).flatMap(({ place, why }) => {
    const match = ranked.find(({ trip }) => trip.place.id === place);
    return match ? [{ match, why }] : [];
  });
  if (named.length > 0) return named;
  return reorder(ranked, 'match', plan.month).map((match) => ({ match, why: '' }));
}

export default function Picks() {
  const params = useLocalSearchParams();
  const [answers, setAnswers] = useState(() => readPlan(params));
  const from = useChangedStart(answers.from);
  const plan = useMemo(() => ({ ...answers, from }), [answers, from]);
  const change = (part: Partial<Plan>) => setAnswers((old) => ({ ...old, ...part }));

  const { ranked, closest, wishes } = useMemo(() => findMatches(plan), [plan]);
  const ai = useAiPicks(plan, ranked);
  const [wanted, setWanted] = useState<Change>('match');
  const changes = useMemo(() => listChanges(ranked, plan.month), [ranked, plan.month]);
  const tab = changes.includes(wanted) ? wanted : 'match';
  const openings = useMemo(() => findOpenings(plan, ranked), [plan, ranked]);

  const best = ranked[0];
  const picks: Pick[] =
    tab === 'match'
      ? choose(ranked, ai.answer, plan)
      : reorder(ranked, tab, plan.month)
          .slice(0, MAX_SUGGESTIONS)
          .map((match) => ({ match, why: '' }));
  const first = picks[0]?.match ?? best;
  const labels =
    tab === 'match'
      ? labelPicks(
          picks.map(({ match }) => match),
          first,
          plan.month,
        )
      : picks.map(({ match }) => gainText(match, best, tab, plan.month));
  const monthName = t(MONTH_NAMES[plan.month - 1]);
  const understood = understoodText(plan.wish);

  return (
    <Page
      title={t(
        ai.isAsking
          ? 'Choosing your trips'
          : ranked.length > 0
            ? titleFor(ranked.length)
            : 'Nothing fits yet',
      )}
      head={<PlanChips plan={plan} onChange={change} />}
    >
      {plan.wish !== '' && (
        <Txt style={styles.from}>
          {understood
            ? t('From your words we understood: {what}.', { what: understood })
            : 'The app could not use your own words, but the AI reads them.'}
        </Txt>
      )}

      {ai.isAsking && (
        <Searching
          text={t('AI is choosing from {places} that you can afford', {
            places: countText(ranked.length, 'place'),
          })}
          photos={ranked.slice(0, 6).map(({ trip }) => PLACE_PHOTOS[trip.place.id])}
        />
      )}

      {!ai.isAsking && best && (
        <Animated.View entering={FadeIn.duration(300)}>
          {changes.length > 1 && (
            <Tabs
              tabs={changes.map((value) => ({ value, name: CHANGE_NAMES[value] }))}
              selected={tab}
              onSelect={setWanted}
            />
          )}
          <Txt accessibilityLiveRegion="polite" tone="soft" style={styles.source}>
            {tab === 'match'
              ? sourceText(ai.answer, ranked.length)
              : t(`${CHANGE_NAMES[tab]} than {place}, and still a good fit.`, {
                  place: t(best.trip.place.name),
                })}
          </Txt>
          <PlaceGrid>
            {picks.map(({ match, why }, index) => (
              <PlaceCard
                key={match.trip.place.id}
                trip={match.trip}
                plan={plan}
                index={index}
                // The AI writes English only.
                text={(!isHindi() && why) || summaryOf(match.trip, wishes, plan.month)}
                tag={picks.length > 1 || tab !== 'match' ? labels[index] : null}
              />
            ))}
          </PlaceGrid>
        </Animated.View>
      )}

      {!best &&
        (closest ? (
          <>
            <Txt style={styles.from}>
              {t('{place} is the closest, but it needs {what}.', {
                place: t(closest.place.name),
                what: needsText(closest),
              })}
            </Txt>
            <PlaceGrid>
              <PlaceCard
                trip={closest}
                plan={plan}
                index={0}
                text={summaryOf(closest, wishes, plan.month)}
              />
            </PlaceGrid>
          </>
        ) : (
          <Txt style={styles.from}>
            {t('No place like this is open in {month}. Change the month, or what you like.', {
              month: monthName,
            })}
          </Txt>
        ))}

      {!ai.isAsking && (
        <>
          <Openings plan={plan} openings={openings} onSelect={change} />
          <View style={styles.links}>
            {ranked.length > MAX_SUGGESTIONS && (
              <TextLink href={{ pathname: '/explore', params: planParams(plan) }}>
                {t('See all {count} places that fit', { count: ranked.length })}
              </TextLink>
            )}
            {ai.ask && best && (
              <Tap onPress={ai.ask} style={styles.ask}>
                <Txt weight="semibold" tone="accent">
                  Let the AI choose again
                </Txt>
              </Tap>
            )}
            <TextLink dismissTo href="/">
              Start again
            </TextLink>
          </View>
          {hasServer && picks.length > 1 && (
            <GroupButton plan={plan} places={picks.map(({ match }) => match.trip.place.id)} />
          )}
          <View style={styles.note}>
            <EstimateNote
              legs={(best
                ? picks.map(({ match }) => match.trip)
                : closest
                  ? [closest]
                  : []
              ).flatMap(({ there, back }) => [...there.legs, ...back.legs])}
            />
          </View>
        </>
      )}
    </Page>
  );
}

/** Friends get a link and vote for one of these trips. */
function GroupButton({ plan, places }: { plan: Plan; places: readonly string[] }) {
  const { request } = useSession();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function start() {
    setBusy(true);
    setProblem('');
    try {
      const body = { ...planParams(plan), places };
      const { id } = await request<{ id: string }>('/api/groups', { body });
      router.push({ pathname: '/together', params: { id } });
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.group}>
      <Icon name="users" size={28} tint={looks.paper.accent} />
      <Txt accessibilityRole="header" size="title" weight="bold">
        Going together?
      </Txt>
      <Txt>Send a link, and everyone votes for one of these trips. No account needed.</Txt>
      <View style={styles.groupButton}>
        <Button label="Let friends vote" onPress={start} busy={busy} />
      </View>
      {problem !== '' && (
        <Txt tone="red" accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      )}
    </View>
  );
}

/** What one or two more days, or a little more money, would open. */
function Openings(props: {
  plan: Plan;
  openings: readonly Opening[];
  onSelect: (change: Partial<Plan>) => void;
}) {
  const { plan, openings, onSelect } = props;
  if (openings.length === 0) return null;
  return (
    <Animated.View
      entering={FadeInDown.duration(420).delay(240).easing(ease)}
      style={styles.openings}
    >
      <Txt accessibilityRole="header" size="title" weight="bold">
        With a little more
      </Txt>
      {openings.map(({ change, trip }) => {
        const more = [
          change.days && countText(change.days - plan.days, 'more day'),
          change.budget && t('{price} more', { price: formatRupees(change.budget - plan.budget) }),
        ].filter((text): text is string => Boolean(text));
        const text = listText(more);
        return (
          <Tap
            key={text}
            accessibilityLabel={`${text}: ${t(trip.place.name)}, ${formatRupees(trip.cost)}. ${t('Change the plan')}`}
            onPress={() => onSelect(change)}
            style={styles.opening}
          >
            <Picture photo={PLACE_PHOTOS[trip.place.id]} style={styles.openingPhoto} />
            <View style={styles.more}>
              <Txt weight="bold">{trip.place.name}</Txt>
              <Txt size="small" tone="soft">
                {t('with {more}', { more: text })}
              </Txt>
            </View>
            <Txt weight="semibold" style={styles.tabular}>
              {formatRupees(trip.cost)}
            </Txt>
            <Icon name="chevronRight" size={20} tint={looks.paper.soft} />
          </Tap>
        );
      })}
    </Animated.View>
  );
}

const titleFor = (count: number) =>
  count === 1
    ? 'Your best trip'
    : t('Your {count} best trips', { count: Math.min(count, MAX_SUGGESTIONS) });

function sourceText(answer: Answer | undefined, count: number): string {
  if (count === 1) return 'This is the only place that fits.';
  if (answer?.problem) return answer.problem;
  return t(
    answer?.picks.length
      ? 'Picked by AI from the best of {places} that fit your days, your budget and what you like.'
      : 'The best of {places} that fit your days, your budget and what you like.',
    { places: countText(count, 'place') },
  );
}

const styles = StyleSheet.create({
  from: { marginBottom: 20 },
  source: { marginTop: 16, marginBottom: 20 },
  openings: { marginTop: 44, gap: 10 },
  group: {
    width: '100%',
    maxWidth: 560,
    marginTop: 32,
    padding: 22,
    gap: 6,
    borderRadius: radius.photo,
    backgroundColor: looks.paper.surface,
  },
  groupButton: { marginTop: 12 },
  opening: {
    minHeight: 72,
    padding: 10,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  openingPhoto: { width: 56, height: 56, borderRadius: 11 },
  more: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  links: { marginTop: 24, flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 },
  ask: { minHeight: 48, justifyContent: 'center' },
  note: { marginTop: 24 },
});
