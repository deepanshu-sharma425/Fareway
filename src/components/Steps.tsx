import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { t } from '@/i18n';
import { color, ease } from '@/theme';

import { useLook } from './Look';

const STOP = 8;
const DOT = 16;

/** The questions as stops on a line. The yellow dot travels from the last one to this one. */
export function Steps({ step, count }: { step: number; count: number }) {
  const look = useLook();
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
      accessibilityLabel={t('Question {step} of {count}', { step, count })}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={step}
      style={styles.line}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View style={[styles.track, { backgroundColor: look.line }]} />
      <Animated.View
        style={[styles.track, styles.done, { backgroundColor: look.ink }, doneStyle]}
      />
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={[
            styles.stop,
            {
              backgroundColor: look.ground,
              borderColor: index < step ? look.ink : look.line,
            },
          ]}
        />
      ))}
      <Animated.View style={[styles.dot, { borderColor: look.ground }, dotStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flex: 1,
    maxWidth: 420,
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 10.5,
    height: 3,
  },
  done: { transformOrigin: 'left' },
  stop: {
    width: STOP,
    height: STOP,
    borderRadius: STOP / 2,
    borderWidth: 2,
  },
  dot: {
    position: 'absolute',
    left: (STOP - DOT) / 2,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 3,
    backgroundColor: color.yellow,
  },
});
