import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { CityNames } from '@/components/CityNames';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { NearCity } from '@/components/NearCity';
import { Options } from '@/components/Options';
import { Question, SignPage, WayBack } from '@/components/Page';
import { Tap } from '@/components/Tap';
import { TravelLine } from '@/components/TravelLine';
import { START_QUESTION } from '@/components/PlanChips';
import { Txt } from '@/components/Txt';
import { findCity } from '@/data/network';
import type { Place } from '@/engine/types';
import { t } from '@/i18n';
import { messageOf } from '@/lib/api';
import { findByName, POPULAR, searchCities } from '@/lib/cities';
import { PLACE_MAX_LENGTH } from '@/lib/place';
import type { PlaceResult } from '@/lib/place';
import { hasServer } from '@/lib/server';
import { setStart, useStart } from '@/lib/start';
import { thisMonth } from '@/lib/trip';
import { useSession } from '@/session/SessionProvider';

/** An AI needs a few letters to work with. */
const MIN_LENGTH = 3;

/** Every town in our list comes up while the person types. For any other place, the AI helps. */
export default function TypePlace() {
  /** Set when another page asked for the city. That page opens again after the answer. */
  const { change, to } = useLocalSearchParams<{
    change?: string;
    /** A place that the person wants to go to. The ways there open after the answer. */
    to?: string;
  }>();
  const navigation = useNavigation();
  const start = useStart();
  const { request } = useSession();
  const [text, setText] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [result, setResult] = useState<PlaceResult | null>(null);
  const [problem, setProblem] = useState('');
  /** Counts the questions, so an answer to an old one is not shown. */
  const question = useRef(0);

  const typed = text.trim();
  const matches = searchCities(typed);
  const canAsk = hasServer && typed.length >= MIN_LENGTH && !findByName(typed);

  function edit(next: string) {
    question.current += 1;
    setText(next);
    setIsAsking(false);
    setResult(null);
    setProblem('');
  }

  function choose(city: Place) {
    if (!navigation.isFocused()) return;
    setStart(city.id);
    if (change && router.canGoBack()) router.back();
    else if (to) {
      router.replace({
        pathname: '/routes',
        params: { from: city.id, to, month: thisMonth(), travellers: 1 },
      });
    } else router.replace({ pathname: '/plan', params: { from: city.id } });
  }

  async function askAi() {
    if (isAsking) return;
    Keyboard.dismiss();
    question.current += 1;
    const current = question.current;
    setIsAsking(true);
    setResult(null);
    setProblem('');
    try {
      const found = await request<PlaceResult>('/api/place', { body: { text: typed } });
      if (current === question.current) setResult(found);
    } catch (error) {
      if (current !== question.current) return;
      setProblem(messageOf(error));
    }
    if (current === question.current) setIsAsking(false);
  }

  function submit() {
    const exact = findByName(typed) ?? (matches.length === 1 ? matches[0] : null);
    if (exact) choose(exact);
    else if (canAsk) askAi();
  }

  const isAnswered = isAsking || result !== null || problem !== '';
  return (
    <SignPage bar={<WayBack />}>
      <Question title={START_QUESTION} />
      <Field
        label="City, town or village in India"
        icon={<Icon name="search" />}
        autoFocus
        value={text}
        onChangeText={edit}
        maxLength={PLACE_MAX_LENGTH}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="go"
        submitBehavior="submit"
        onSend={submit}
      />

      {!isAnswered && matches.length > 0 && (
        <View style={styles.matches}>
          <Options
            label="Cities with this name"
            large
            options={matches.map(({ id, name, state }) => ({
              value: id,
              name: t(name),
              detail: state === name ? undefined : t(state),
              icon: 'pin' as const,
            }))}
            onSelect={(id) => {
              const city = findCity(id);
              if (city) choose(city);
            }}
          />
        </View>
      )}
      {!isAnswered && canAsk && (
        <Animated.View entering={FadeIn.duration(240)}>
          <Tap onPress={askAi} style={styles.ask}>
            <Txt weight="bold" tone="accent">
              {t(
                matches.length > 0
                  ? 'None of these? Find “{place}” with AI'
                  : 'Find “{place}” with AI',
                { place: typed },
              )}
            </Txt>
          </Tap>
        </Animated.View>
      )}
      {!isAnswered && !canAsk && typed.length >= MIN_LENGTH && matches.length === 0 && (
        <Txt style={styles.answer}>We do not know this place. Type the nearest city.</Txt>
      )}
      {(change || to) && typed === '' && (
        <View style={styles.matches}>
          <CityNames label={START_QUESTION} cities={POPULAR} selected={start} onSelect={choose} />
        </View>
      )}

      <View accessibilityLiveRegion="polite" style={isAnswered && styles.answer}>
        {isAsking && (
          <Animated.View entering={FadeIn.duration(240)} style={styles.asking}>
            <Txt>{t('AI is looking for {place}', { place: typed })}</Txt>
            <TravelLine active={false} busy />
          </Animated.View>
        )}
        {result && <Answer result={result} onStart={choose} />}
        {problem !== '' && <Txt>{problem}</Txt>}
      </View>
    </SignPage>
  );
}

function Answer({ result, onStart }: { result: PlaceResult; onStart: (city: Place) => void }) {
  if (result.kind === 'abroad') {
    return (
      <Txt>
        {t(
          '{place} is not in India. Fareway plans trips that start in India, so type a place in India.',
          { place: result.name },
        )}
      </Txt>
    );
  }
  const city = result.kind === 'city' ? findCity(result.city) : null;
  if (result.kind !== 'city' || !city) {
    return <Txt>AI could not find this place. Check the spelling, or type the nearest city.</Txt>;
  }
  return (
    <NearCity
      text={
        result.name === city.name
          ? 'AI found {city}.'
          : t('{place} is close to {city}.', { place: result.name })
      }
      city={city}
      onStart={onStart}
    />
  );
}

const styles = StyleSheet.create({
  matches: { marginTop: 20 },
  ask: { minHeight: 56, justifyContent: 'center' },
  asking: { gap: 16 },
  answer: { marginTop: 24 },
});
