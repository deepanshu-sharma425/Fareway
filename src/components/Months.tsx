import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { CROWD_NAMES } from '@/engine/crowds';
import type { Crowd, Month } from '@/engine/types';
import { t } from '@/i18n';
import { MONTH_NAMES } from '@/lib/trip';
import { color, ease, looks, WIDE } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

/** The height for one step from quiet to very full. */
const BAR = 9;

interface Props {
  best: readonly Month[];
  selected: Month;
  /** How full it is in each month. */
  crowds?: readonly Crowd[];
  onSelect: (month: Month) => void;
}

/**
 * The whole year at once. The good months are green, the bars show how full it is, and a tap changes
 * the trip to that month.
 */
export function Months({ best, selected, crowds, onSelect }: Props) {
  const isWide = useWindowDimensions().width >= WIDE;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('Month')} style={styles.months}>
      {MONTH_NAMES.map((name, index) => {
        const month = (index + 1) as Month;
        const isBest = best.includes(month);
        return (
          <Tap
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={[
              t(name),
              isBest && t('a good month'),
              crowds && t(CROWD_NAMES[crowds[index]]),
            ]
              .filter(Boolean)
              .join(', ')}
            aria-checked={month === selected}
            onPress={() => onSelect(month)}
            style={styles.month}
          >
            {crowds && (
              <View style={styles.crowd}>
                <View
                  style={[
                    styles.bar,
                    { height: crowds[index] * BAR },
                    month === selected && styles.barSelected,
                  ]}
                />
              </View>
            )}
            <View style={[styles.block, isBest && styles.best]}>
              <Txt
                size="small"
                weight={month === selected ? 'bold' : 'regular'}
                style={isBest && styles.onBest}
              >
                {isWide ? t(name.slice(0, 3)) : t(name).slice(0, 1)}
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
  months: { flexDirection: 'row', gap: 4 },
  month: { flex: 1, gap: 4 },
  crowd: { height: BAR * 4, alignItems: 'center', justifyContent: 'flex-end' },
  bar: {
    width: 10,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: '#A9B5AE',
  },
  barSelected: { backgroundColor: looks.paper.ink },
  block: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#EAEFEC',
  },
  best: { backgroundColor: color.green },
  onBest: { color: color.white },
  mark: { height: 5, borderRadius: 2.5, backgroundColor: color.yellow },
});
