import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import type { Month } from '@/engine/types';
import { MONTH_NAMES } from '@/lib/trip';
import { color, ease, WIDE } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  best: readonly Month[];
  selected: Month;
  onSelect: (month: Month) => void;
}

/** The whole year at once. The good months are green, and a tap changes the trip to that month. */
export function Months({ best, selected, onSelect }: Props) {
  const isWide = useWindowDimensions().width >= WIDE;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Month" style={styles.months}>
      {MONTH_NAMES.map((name, index) => {
        const month = (index + 1) as Month;
        const isBest = best.includes(month);
        return (
          <Tap
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={`${name}${isBest ? ', a good month' : ''}`}
            aria-checked={month === selected}
            onPress={() => onSelect(month)}
            style={styles.month}
          >
            <View style={[styles.block, isBest && styles.best]}>
              <Txt
                size="small"
                weight={month === selected ? 'bold' : 'regular'}
                style={isBest && styles.onBest}
              >
                {name.slice(0, isWide ? 3 : 1)}
              </Txt>
            </View>
            <Mark shown={month === selected} />
          </Tap>
        );
      })}
    </View>
  );
}

function Mark({ shown }: { shown: boolean }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleX: withTiming(shown ? 1 : 0, { duration: 320, easing: ease }) }],
  }));
  return <Animated.View style={[styles.mark, style]} />;
}

const styles = StyleSheet.create({
  months: { flexDirection: 'row', gap: 3 },
  month: { flex: 1, gap: 3 },
  block: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAEFEC',
  },
  best: { backgroundColor: color.green },
  onBest: { color: color.white },
  mark: { height: 5, backgroundColor: color.yellow },
});
