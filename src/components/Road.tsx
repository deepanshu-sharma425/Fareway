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

/** The whole road, or only its middle line. */
const SIZES = {
  road: { dash: 44, gap: 32, thick: 5, height: 64, driveMs: 6000 },
  line: { dash: 26, gap: 18, thick: 4, height: 4, driveMs: 1800 },
};
/** Enough for the widest window, also at the end of the drive. */
const DASHES = 90;
/** So many dashes go by before the car stops. */
const DRIVE = 12;

/**
 * A road seen from above. The yellow middle line moves as if you were driving, and after a few
 * seconds the car stops: a line that never rests distracts, and it uses battery.
 */
export function Road({ size = 'road' }: { size?: keyof typeof SIZES }) {
  const { dash, gap, thick, height, driveMs } = SIZES[size];
  const step = dash + gap;
  const moved = useSharedValue(0);
  useEffect(() => {
    moved.set(withTiming(1, { duration: driveMs, easing: Easing.out(Easing.quad) }));
    return () => cancelAnimation(moved);
  }, [moved, driveMs]);
  const drive = useAnimatedStyle(() => ({
    transform: [{ translateX: -moved.get() * DRIVE * step }],
  }));

  return (
    <View aria-hidden style={[styles.road, { height }, size === 'road' && styles.edges]}>
      <Animated.View style={[styles.dashes, { gap, width: DASHES * step }, drive]}>
        {Array.from({ length: DASHES }, (_, index) => (
          <View key={index} style={[styles.dash, { width: dash, height: thick }]} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  road: { justifyContent: 'center', overflow: 'hidden' },
  edges: { borderTopWidth: 2, borderBottomWidth: 2, borderColor: color.white },
  dashes: { flexDirection: 'row' },
  dash: { backgroundColor: color.yellow },
});
