import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { color, ease } from '@/theme';

const STOP = 9;
const DOT = 13;

/** The questions as stops on a line. The yellow dot travels from the last one to this one. */
export function Steps({ step, count }: { step: number; count: number }) {
  const [width, setWidth] = useState(0);
  const at = useSharedValue(Math.max(0, step - 2) / (count - 1));

  useEffect(() => {
    at.set(withDelay(120, withTiming((step - 1) / (count - 1), { duration: 700, easing: ease })));
  }, [at, step, count]);

  const doneStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: at.get() }] }));
  const dotStyle = useAnimatedStyle(() => ({
    opacity: width === 0 ? 0 : 1,
    transform: [{ translateX: at.get() * (width - STOP) }],
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Question ${step} of ${count}`}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={step}
      style={styles.line}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View style={styles.track} />
      <Animated.View style={[styles.track, styles.done, doneStyle]} />
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.stop, index < step && styles.stopDone]} />
      ))}
      <Animated.View style={[styles.dot, dotStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 11,
    height: 2,
    backgroundColor: color.line,
  },
  done: { backgroundColor: color.green, transformOrigin: 'left' },
  stop: {
    width: STOP,
    height: STOP,
    borderRadius: STOP / 2,
    borderWidth: 1.75,
    borderColor: color.line,
    backgroundColor: color.paper,
  },
  stopDone: { borderColor: color.green },
  dot: {
    position: 'absolute',
    left: (STOP - DOT) / 2,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 1.5,
    borderColor: color.ink,
    backgroundColor: color.yellow,
  },
});
