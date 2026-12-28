import { router, useNavigation } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AccountSheet } from '@/components/AccountSheet';
import { Avatar } from '@/components/Avatar';
import { CityNames } from '@/components/CityNames';
import { Icon } from '@/components/Icon';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { Logo } from '@/components/Logo';
import { useLook } from '@/components/Look';
import { NearCity } from '@/components/NearCity';
import { Question, SignPage } from '@/components/Page';
import { Tap } from '@/components/Tap';
import { TravelLine } from '@/components/TravelLine';
import { START_QUESTION } from '@/components/TripBlanks';
import { Txt } from '@/components/Txt';
import { findCity } from '@/data/network';
import type { Place } from '@/engine/types';
import { MAX_CITY_KM, nearestCity, POPULAR } from '@/lib/cities';
import { locate, locateRoughly } from '@/lib/locate';
import { aboutFareway } from '@/lib/metadata';
import { hasServer } from '@/lib/server';
import { setStart, useStart } from '@/lib/start';
import { useSession } from '@/session/SessionProvider';
import { ease } from '@/theme';

export const generateMetadata = () => aboutFareway;

/** The first page asks one question and shows nothing else. */
export default function Home() {
  const start = useStart();
  const navigation = useNavigation();

  // The city from the last visit is always there, also when it is not a large one.
  const known = findCity(start);
  const cities = known && !POPULAR.includes(known) ? [known, ...POPULAR] : POPULAR;

  function choose(city: Place) {
    // The second tap of a double tap comes when the next page is already open.
    if (!navigation.isFocused()) return;
    setStart(city.id);
    router.push({ pathname: '/plan', params: { from: city.id } });
  }

  return (
    <SignPage
      bar={
        <>
          <Logo />
          {/* Without a server there are no accounts, and so no settings. */}
          {hasServer ? <Account /> : <LanguageSwitch short />}
        </>
      }
    >
      <Question title={START_QUESTION} />
      <Animated.View entering={FadeInDown.duration(420).delay(90).easing(ease)}>
        <OtherWays onSelect={choose} />
      </Animated.View>
      <CityNames label={START_QUESTION} cities={cities} selected={start} onSelect={choose} />
    </SignPage>
  );
}

/** For a place that is not one of the names below: type it, or let the phone find it. */
function OtherWays({ onSelect }: { onSelect: (city: Place) => void }) {
  const look = useLook();
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState<{ city: Place; isRough: boolean } | null>(null);
  const [problem, setProblem] = useState('');

  async function findMe() {
    setBusy(true);
    setNear(null);
    setProblem('');
    const exact = await locate();
    const isRough = exact === 'failed';
    const spot = isRough ? await locateRoughly() : exact;
    setBusy(false);
    if (spot === 'denied') setProblem('Location is not allowed. Pick a city, or type your place.');
    else if (spot === null) setProblem('No location found. Pick a city, or type your place.');
    else {
      const { city, km } = nearestCity(spot);
      if (km <= MAX_CITY_KM) setNear({ city, isRough });
      // A connection through another country says nothing about the person.
      else if (isRough) setProblem('No location found. Pick a city, or type your place.');
      else setProblem('Fareway plans trips that start in India. Pick a city.');
    }
  }

  return (
    <View style={styles.other}>
      <Tap
        accessibilityRole="link"
        onPress={() => router.push('/place')}
        style={[styles.search, { borderBottomColor: look.soft }]}
      >
        <Icon name="search" tint={look.accent} />
        <Txt tone="soft" style={styles.searchText}>
          Type any city or village
        </Txt>
      </Tap>
      <Tap onPress={findMe} disabled={busy} aria-busy={busy} style={styles.locate}>
        <Icon name="locate" tint={look.accent} />
        <View>
          <Txt weight="bold" tone="accent">
            {busy ? 'Finding you' : 'Use my location'}
          </Txt>
          {busy && <TravelLine active={false} busy />}
        </View>
      </Tap>
      <View accessibilityLiveRegion="polite">
        {near && (
          <NearCity
            text={near.isRough ? 'Are you near {city}?' : 'You are near {city}.'}
            note={
              near.isRough
                ? 'This is from your internet connection, so it can be wrong.'
                : undefined
            }
            city={near.city}
            onStart={onSelect}
          />
        )}
        {problem !== '' && <Txt>{problem}</Txt>}
      </View>
    </View>
  );
}

function Account() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        accessibilityLabel="Account and settings"
        style={styles.account}
      >
        <Avatar name={user?.name ?? ''} />
      </Tap>
      <AccountSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  // Larger than the circle, so it is easy to tap. The circle still ends where the text ends.
  account: {
    width: 48,
    height: 48,
    marginRight: -6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  other: { marginBottom: 16 },
  search: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 2,
  },
  searchText: { fontSize: 20 },
  locate: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 14 },
});
