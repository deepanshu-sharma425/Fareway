import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { formatRupees } from '@/engine/prosCons';
import { t } from '@/i18n';
import { color, ease, looks } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { Txt } from './Txt';

export interface CostLine {
  icon: IconName;
  name: string;
  /** How the amount is made up, like "4 nights". */
  detail: string;
  amount: number;
}

/** Where the money goes. The green line shows how large each part is next to the largest one. */
export function CostLines({ lines }: { lines: readonly CostLine[] }) {
  const largest = Math.max(...lines.map(({ amount }) => amount), 1);
  return (
    <View style={styles.lines}>
      {lines.map(({ icon, name, detail, amount }, index) => (
        <View
          key={name}
          accessible
          accessibilityLabel={`${t(name)}, ${t(detail)}, ${formatRupees(amount)}`}
          style={styles.line}
        >
          <Icon name={icon} tint={looks.paper.soft} />
          <View style={styles.inside}>
            <View style={styles.texts}>
              <Txt weight="semibold" style={styles.name}>
                {t(name)}
                <Txt size="small" tone="soft">{`  ${t(detail)}`}</Txt>
              </Txt>
              <Txt weight="semibold" style={styles.amount}>
                {formatRupees(amount)}
              </Txt>
            </View>
            <Share share={amount / largest} delay={index * 60} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Share({ share, delay }: { share: number; delay: number }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(delay, withTiming(share, { duration: 600, easing: ease })));
  }, [share, delay, shown]);
  const style = useAnimatedStyle(() => ({ width: `${shown.get() * 100}%` }));
  return <Animated.View style={[styles.share, style]} />;
}

const styles = StyleSheet.create({
  lines: { gap: 16 },
  line: { flexDirection: 'row', gap: 14 },
  inside: { flex: 1 },
  texts: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  name: { flexShrink: 1 },
  amount: { fontVariant: ['tabular-nums'] },
  share: { height: 6, marginTop: 5, borderRadius: 3, backgroundColor: color.green },
});
