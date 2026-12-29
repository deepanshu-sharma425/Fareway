import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { isSameTrip } from '@/lib/savedTrip';
import type { NewTrip } from '@/lib/savedTrip';
import { messageOf } from '@/lib/api';
import { useSavedTrips } from '@/saved/SavedTripsProvider';
import { color, ease, radius } from '@/theme';

import { Icon } from './Icon';
import { RoundButton } from './RoundButton';
import { Txt } from './Txt';

export function SaveButton({ trip }: { trip: NewTrip }) {
  const { trips, save, remove } = useSavedTrips();
  /** The heart changes at once, and goes back if the server says no. */
  const [goal, setGoal] = useState<boolean | null>(null);
  const [problem, setProblem] = useState('');
  const saved = trips?.find((item) => isSameTrip(item, trip));
  const isOn = goal ?? Boolean(saved);

  async function toggle() {
    setGoal(!saved);
    setProblem('');
    try {
      await (saved ? remove(saved.id) : save(trip));
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setGoal(null);
    }
  }

  return (
    <View>
      <RoundButton
        onPress={toggle}
        disabled={goal !== null}
        label={isOn ? 'Saved. Tap to remove' : 'Save this route'}
      >
        {/* A new key, so the heart jumps when it changes. */}
        <Animated.View key={isOn ? 'saved' : 'open'} entering={ZoomIn.duration(320).easing(ease)}>
          <Icon name="heart" size={21} tint={isOn ? color.yellow : color.white} isFull={isOn} />
        </Animated.View>
      </RoundButton>
      {problem !== '' && (
        <Animated.View entering={FadeIn} accessibilityLiveRegion="polite" style={styles.problem}>
          <Txt size="small">{problem}</Txt>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  problem: {
    position: 'absolute',
    top: 48,
    right: 0,
    width: 220,
    padding: 12,
    borderRadius: radius.control,
    backgroundColor: 'rgba(7, 52, 34, 0.92)',
  },
});
