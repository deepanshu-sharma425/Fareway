import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { isSameTrip } from '@/lib/savedTrip';
import type { NewTrip } from '@/lib/savedTrip';
import { messageOf } from '@/lib/api';
import { useSavedTrips } from '@/saved/SavedTripsProvider';
import { color, ease } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export function SaveButton({ trip }: { trip: NewTrip }) {
  const { trips, save, remove } = useSavedTrips();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const saved = trips?.find((item) => isSameTrip(item, trip));

  async function toggle() {
    setBusy(true);
    setProblem('');
    try {
      await (saved ? remove(saved.id) : save(trip));
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.row}>
      {problem !== '' && (
        <Animated.View entering={FadeIn} accessibilityLiveRegion="polite" style={styles.problem}>
          <Txt size="small" tone="red">
            {problem}
          </Txt>
        </Animated.View>
      )}
      <Tap
        onPress={toggle}
        disabled={busy}
        accessibilityLabel={saved ? 'Saved. Tap to remove' : 'Save this route'}
        style={styles.button}
      >
        {saved && <Animated.View entering={ZoomIn.duration(320).easing(ease)} style={styles.dot} />}
        <Txt weight="semibold" tone="accent">
          {saved ? 'Saved' : 'Save'}
        </Txt>
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 },
  problem: { flexShrink: 1 },
  button: {
    height: 48,
    minWidth: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.yellow },
});
