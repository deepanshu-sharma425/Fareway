import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { color } from '@/theme';

const DASH = 44;
const GAP = 32;
const STEP = DASH + GAP;
/** Enough for the widest window, also at the end of the drive. */
const DASHES = 48;
/** So many dashes go by before the car stops. */
const DRIVE = 12;

/**
 * A road seen from above. The yellow middle line moves as if you were driving, and after a few
 * seconds the car stops: a line that never rests distracts, and it uses battery.
 */
export function Road() {
  const moved = useSharedValue(0);
  useEffect(() => {
    moved.set(withTiming(1, { duration: 6000, easing: Easing.out(Easing.quad) }));
    return () => cancelAnimation(moved);
  }, [moved]);
  const drive = useAnimatedStyle(() => ({
    transform: [{ translateX: -moved.get() * DRIVE * STEP }],
  }));

  return (
    <View aria-hidden style={styles.road}>
      <Animated.View style={[styles.dashes, drive]}>
        {Array.from({ length: DASHES }, (_, index) => (
          <View key={index} style={styles.dash} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  road: {
    height: 64,
    justifyContent: 'center',
    overflow: 'hidden',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: color.paper,
  },
  dashes: { flexDirection: 'row', gap: GAP, width: DASHES * STEP },
  dash: { width: DASH, height: 5, backgroundColor: color.yellow },
});
