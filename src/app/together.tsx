import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { ChosenMark } from '@/components/Options';
import { Page } from '@/components/Page';
import { PlaceCard, PlaceGrid } from '@/components/PlaceCard';
import { Tap } from '@/components/Tap';
import { TextLink } from '@/components/TextLink';
import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { formatRupees } from '@/engine/prosCons';
import { summaryOf } from '@/engine/reasons';
import { t } from '@/i18n';
import { api, messageOf } from '@/lib/api';
import { leaderOf, standings, VOTER_NAME_MAX } from '@/lib/group';
import type { Group, Standing } from '@/lib/group';
import { metadataOf } from '@/lib/metadata';
import { planFor, readWishes } from '@/lib/matches';
import { planText, readPlan } from '@/lib/plan';
import { siteAddress } from '@/lib/server';
import { shareLink } from '@/lib/share';
import { countText, MONTH_NAMES } from '@/lib/trip';
import { useHome, useSession } from '@/session/SessionProvider';
import { load, save } from '@/session/storage';
import { ease, looks, radius } from '@/theme';

/** Proves that a vote is from this device. */
const VOTER_KEY = 'fareway.voter';
/** The votes of the others show up by themselves. */
const REFRESH_MS = 15_000;

function useGroup(id: string) {
  const [group, setGroup] = useState<Group | null>(null);
  const [problem, setProblem] = useState('');
  const voter = useRef<string | null>(null);
  const votes = useRef(0);

  const refresh = useCallback(async () => {
    const before = votes.current;
    voter.current ??= await load(VOTER_KEY).catch(() => null);
    const { voter: secret, ...found } = await api<Group & { voter?: string }>(
      `/api/groups/${encodeURIComponent(id)}`,
      { headers: voter.current ? { 'x-voter': voter.current } : {} },
    );
    if (secret) {
      voter.current = secret;
      save(VOTER_KEY, secret).catch(() => {
        // Without storage the next visit is a new voter.
      });
    }
    // An answer from before the last vote would show the old vote again.
    if (before === votes.current) setGroup(found);
    setProblem('');
  }, [id]);

  useEffect(() => {
    refresh().catch((error: unknown) => setProblem(messageOf(error)));
    const timer = setInterval(() => {
      // Without a connection the last votes stay on the screen.
      if (AppState.currentState === 'active') refresh().catch(() => {});
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const vote = async (name: string, place: string) => {
    const body = { voter: voter.current, name, place };
    const found = await api<Group>(`/api/groups/${encodeURIComponent(id)}`, { body });
    votes.current += 1;
    setGroup(found);
  };
  return { group, problem, vote };
}

export const generateMetadata = () =>
  metadataOf(
    'Vote on a trip',
    'Your friends want to know which trip you like best. You do not need an account.',
  );

/** A few trips, and who wants which one. Anyone with the link can vote. */
export default function Together() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { group, problem, vote } = useGroup(id);
  const { user } = useSession();
  const home = useHome();
  // Friends can vote without an account, and then they have no settings.
  const language = !user && <LanguageSwitch short />;

  if (!group) {
    return (
      <Page title="Vote on a trip" action={language}>
        {problem ? <Txt>{problem}</Txt> : <TravelLine active={false} busy />}
        {problem !== '' && (
          <TextLink dismissTo href={home}>
            Plan a trip
          </TextLink>
        )}
      </Page>
    );
  }

  const plan = readPlan(group.plan);
  const list = standings(group);
  return (
    <Page
      title={t('{name} asks: where to?', { name: group.by })}
      subtitle={t('{plan}, in {month}, for up to {budget} each', {
        plan: planText(plan),
        month: t(MONTH_NAMES[plan.month - 1]),
        budget: formatRupees(plan.budget),
      })}
      action={language}
    >
      <Votes
        key={user?.id ?? ''}
        id={id}
        group={group}
        list={list}
        firstName={user?.name.split(' ')[0] ?? ''}
        isGuest={!user}
        onVote={vote}
      />
    </Page>
  );
}

function Votes(props: {
  id: string;
  group: Group;
  list: readonly Standing[];
  firstName: string;
  isGuest: boolean;
  onVote: (name: string, place: string) => Promise<void>;
}) {
  const { id, group, list, firstName, isGuest, onVote } = props;
  const plan = readPlan(group.plan);
  const wishes = readWishes(plan);
  const [name, setName] = useState(firstName);
  const [nameError, setNameError] = useState('');
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [news, setNews] = useState('');
  const nameInput = useRef<TextInputInstance>(null);

  async function choose(place: string) {
    if (busy) return;
    if (!name.trim()) {
      setNameError('Type your name first, so the others know who voted.');
      nameInput.current?.focus();
      return;
    }
    setBusy(place);
    setProblem('');
    try {
      await onVote(name, place);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy('');
    }
  }

  async function share() {
    const result = await shareLink(
      t('Where should we go? Vote here:'),
      `${siteAddress()}/together?id=${id}`,
    );
    if (result === 'copied') setNews('The link is copied. Send it to your friends.');
    if (result === 'failed') setNews('Copy the address of this page and send it to your friends.');
  }

  return (
    <>
      <View style={styles.top}>
        <Txt accessibilityLiveRegion="polite" size="title" weight="bold">
          {resultText(list)}
        </Txt>
        <Button label="Send the link to friends" onPress={share} />
        {news !== '' && (
          <Animated.View entering={FadeIn.duration(200)} accessibilityLiveRegion="polite">
            <Txt>{news}</Txt>
          </Animated.View>
        )}
        <Field
          ref={nameInput}
          label="Your name"
          value={name}
          maxLength={VOTER_NAME_MAX}
          error={nameError}
          onChangeText={(text) => {
            setName(text);
            setNameError('');
          }}
          autoComplete="given-name"
          autoCapitalize="words"
          returnKeyType="done"
        />
        {problem !== '' && (
          <Txt tone="red" accessibilityLiveRegion="polite">
            {problem}
          </Txt>
        )}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('Your vote')}>
        <PlaceGrid>
          {list.map(({ place, names }, index) => {
            const trip = planFor(plan, place)?.best;
            if (!trip) return null;
            const isMine = group.mine === place.id;
            return (
              <PlaceCard
                key={place.id}
                trip={trip}
                plan={plan}
                index={index}
                still={isGuest}
                text={summaryOf(trip, wishes, plan.month)}
              >
                <Tap
                  accessibilityRole="radio"
                  accessibilityLabel={t('Vote for {place}', { place: t(place.name) })}
                  aria-checked={isMine}
                  aria-busy={busy === place.id}
                  onPress={() => choose(place.id)}
                  style={[styles.vote, isMine && styles.mine]}
                >
                  <Txt weight="bold" tone={isMine ? 'ink' : 'accent'} style={styles.voteText}>
                    {isMine ? 'Your vote' : t('Vote for {place}', { place: t(place.name) })}
                  </Txt>
                  {isMine && <ChosenMark />}
                </Tap>
                <Animated.View
                  layout={LinearTransition.duration(300).easing(ease)}
                  style={styles.voters}
                >
                  {names.length > 0 && (
                    <View aria-hidden style={styles.faces}>
                      {names.slice(0, 4).map((voter, at) => (
                        <View key={`${voter} ${at}`} style={[styles.face, at > 0 && styles.next]}>
                          <Avatar name={voter} size={28} />
                        </View>
                      ))}
                    </View>
                  )}
                  <Txt size="small" tone="soft" style={styles.voteText}>
                    {names.length > 0
                      ? `${countText(names.length, 'vote')}: ${names.join(', ')}`
                      : 'No votes yet'}
                  </Txt>
                </Animated.View>
              </PlaceCard>
            );
          })}
        </PlaceGrid>
      </View>
      <Txt size="small" tone="soft" style={styles.note}>
        Everyone with the link can vote and see the names. The vote and the names are deleted after
        60 days.
      </Txt>
      {isGuest && <TextLink href="/sign-in">Plan your own trip with Fareway</TextLink>}
    </>
  );
}

function resultText(list: readonly Standing[]): string {
  if (list.every(({ names }) => names.length === 0)) return t('Nobody has voted yet');
  const leader = leaderOf(list);
  if (!leader) return t('No winner yet, there is a tie');
  return t('{place} is ahead with {votes}', {
    place: t(leader.place.name),
    votes: countText(leader.names.length, 'vote'),
  });
}

const styles = StyleSheet.create({
  top: { width: '100%', maxWidth: 440, gap: 20, marginBottom: 32 },
  vote: {
    minHeight: 54,
    marginTop: 14,
    marginBottom: 10,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderRadius: radius.tile,
    borderColor: looks.paper.chosen,
    backgroundColor: looks.paper.chosen,
  },
  mine: { borderColor: looks.paper.accent },
  voters: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  faces: { flexDirection: 'row' },
  face: { padding: 2, borderRadius: 16, backgroundColor: looks.paper.ground },
  next: { marginLeft: -10 },
  voteText: { flexShrink: 1 },
  note: { marginTop: 36 },
});
