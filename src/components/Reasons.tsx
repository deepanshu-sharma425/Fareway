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
import { color, ease, looks, radius } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { Txt } from './Txt';

const ICONS: Record<Reason['kind'], IconName> = {
  wishes: 'heart',
  words: 'search',
  weather: 'sun',
  time: 'clock',
  company: 'users',
  money: 'wallet',
};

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
          style={styles.reason}
        >
          <View style={styles.icon}>
            <Icon name={ICONS[kind]} size={21} tint={looks.paper.accent} />
          </View>
          <View style={styles.texts}>
            <View style={styles.titles}>
              <Txt weight="bold">{title}</Txt>
              <Txt size="small" weight="semibold" tone={score < 0.35 ? 'red' : 'accent'}>
                {wordFor(score)}
              </Txt>
            </View>
            <Txt size="small" tone="soft">
              {text}
            </Txt>
            <Line score={score} delay={index * 70} />
          </View>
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
  reasons: { gap: 20 },
  reason: { flexDirection: 'row', gap: 14 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: looks.paper.surface,
  },
  texts: { flex: 1 },
  titles: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
  track: {
    height: 5,
    marginTop: 8,
    borderRadius: 2.5,
    overflow: 'hidden',
    backgroundColor: looks.paper.line,
  },
  line: { height: 5, borderRadius: 2.5, backgroundColor: color.green },
});
