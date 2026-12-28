import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import type { Reason } from '@/engine/reasons';
import { t } from '@/i18n';
import { color, ease, looks } from '@/theme';

import { Txt } from './Txt';

/** In words too, so nobody has to read the length of a line. */
const wordFor = (score: number) =>
  score >= 0.8 ? 'very good' : score >= 0.6 ? 'good' : score >= 0.35 ? 'fair' : 'weak';

/** Why the trip fits, and where it does not. A full line is a perfect fit. */
export function Reasons({ reasons }: { reasons: readonly Reason[] }) {
  return (
    <View style={styles.reasons}>
      {reasons.map(({ kind, title, text, score }, index) => (
        <View
          key={kind}
          accessible
          accessibilityLabel={`${t(title)}, ${t(wordFor(score))}. ${text}`}
        >
          <View style={styles.titles}>
            <Txt weight="bold">{title}</Txt>
            <Txt size="small" tone={score < 0.35 ? 'red' : 'soft'}>
              {wordFor(score)}
            </Txt>
          </View>
          <Line score={score} delay={index * 70} />
          <Txt style={styles.text}>{text}</Txt>
        </View>
      ))}
    </View>
  );
}

function Line({ score, delay }: { score: number; delay: number }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(delay, withTiming(score, { duration: 640, easing: ease })));
  }, [score, delay, shown]);
  const style = useAnimatedStyle(() => ({ width: `${shown.get() * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.line, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  reasons: { gap: 18 },
  titles: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  track: { height: 4, marginTop: 4, backgroundColor: looks.paper.line },
  line: { height: 4, backgroundColor: color.green },
  text: { marginTop: 6 },
});
