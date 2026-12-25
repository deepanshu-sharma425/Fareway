import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import type { Leg, Mode } from '@/engine/types';
import { color, ease } from '@/theme';

const STOP = 9;
const LEG_MS = 380;

/** A train is a strong line, a flight is dashed, and a road is thin. */
const LOOKS: Record<Mode, { stroke: string; strokeWidth: number; strokeDasharray?: number[] }> = {
  train: { stroke: color.green, strokeWidth: 3 },
  flight: { stroke: color.green, strokeWidth: 1.75, strokeDasharray: [5, 4] },
  bus: { stroke: color.ink, strokeWidth: 1.25 },
  taxi: { stroke: color.ink, strokeWidth: 1.25 },
  car: { stroke: color.ink, strokeWidth: 1.25 },
};

function useProgress(delay: number) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withDelay(delay, withTiming(1, { duration: LEG_MS, easing: ease })));
  }, [delay, progress]);
  return progress;
}

/** One leg. It grows from its start to its end, and fills its parent. */
export function Track({ mode, axis, delay }: { mode: Mode; axis: 'x' | 'y'; delay: number }) {
  const progress = useProgress(delay);
  const isX = axis === 'x';
  const grow = useAnimatedStyle(() => ({
    transform: [isX ? { scaleX: progress.get() } : { scaleY: progress.get() }],
  }));
  return (
    <Animated.View style={[isX ? styles.across : styles.down, grow]}>
      <Svg width={isX ? '100%' : STOP} height={isX ? STOP : '100%'}>
        <Line
          x1={isX ? 0 : STOP / 2}
          y1={isX ? STOP / 2 : 0}
          x2={isX ? '100%' : STOP / 2}
          y2={isX ? STOP / 2 : '100%'}
          {...LOOKS[mode]}
        />
      </Svg>
    </Animated.View>
  );
}

export function StopDot({ delay, isEnd = false }: { delay: number; isEnd?: boolean }) {
  const progress = useProgress(delay);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: progress.get() }] }));
  return <Animated.View style={[styles.stop, isEnd && styles.end, pop]} />;
}

export const legDelay = (index: number) => 120 + index * (LEG_MS * 0.6);

/** The whole route on one line. A leg that takes twice as long is twice as long here. */
export function RouteLine({ legs, delay = 0 }: { legs: readonly Leg[]; delay?: number }) {
  const total = legs.reduce((sum, { connection }) => sum + connection.hours, 0);
  return (
    <View style={styles.route} aria-hidden>
      <StopDot delay={delay} />
      {legs.map(({ connection }, index) => (
        <View
          key={connection.id}
          style={[styles.leg, { flexGrow: Math.max(connection.hours, total * 0.1) }]}
        >
          <Track mode={connection.mode} axis="x" delay={delay + legDelay(index)} />
          <StopDot delay={delay + legDelay(index + 1)} isEnd={index === legs.length - 1} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  route: { flexDirection: 'row', alignItems: 'center', height: 20 },
  leg: { flexDirection: 'row', alignItems: 'center', flexBasis: 0 },
  across: { flex: 1, height: STOP, transformOrigin: 'left' },
  down: { position: 'absolute', top: 0, bottom: 0, width: STOP, transformOrigin: 'top' },
  stop: {
    width: STOP,
    height: STOP,
    borderRadius: STOP / 2,
    borderWidth: 1.75,
    borderColor: color.ink,
    backgroundColor: color.paper,
  },
  end: { backgroundColor: color.yellow },
});
