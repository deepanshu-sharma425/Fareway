import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { ease } from '@/theme';

import { useLook } from './Look';

const DOT = 8;

interface Props {
  active: boolean;
  busy?: boolean;
  /** One colour for all of it, for a line on a button. */
  tint?: string;
}

/**
 * The line under inputs and buttons. It fills with colour when active. While something loads, a dot
 * travels along it, so the app needs no spinner.
 */
export function TravelLine({ active, busy = false, tint }: Props) {
  const look = useLook();
  const [width, setWidth] = useState(0);
  const fill = useSharedValue(0);
  const trip = useSharedValue(0);

  useEffect(() => {
    fill.set(withTiming(active || busy ? 1 : 0, { duration: 420, easing: ease }));
  }, [active, busy, fill]);

  useEffect(() => {
    if (!busy) return;
    trip.set(0);
    trip.set(
      withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
    return () => cancelAnimation(trip);
  }, [busy, trip]);

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.get() }] }));
  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: trip.get() * (width - DOT) }],
  }));

  return (
    <View
      style={[styles.line, { backgroundColor: look.line }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View style={[styles.fill, { backgroundColor: tint ?? look.accent }, fillStyle]} />
      {busy && (
        <Animated.View style={[styles.dot, { backgroundColor: tint ?? look.dot }, dotStyle]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { height: 1 },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -0.5,
    height: 2,
    transformOrigin: 'left',
  },
  dot: {
    position: 'absolute',
    top: -(DOT - 1) / 2,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
});
