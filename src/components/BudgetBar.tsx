import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { formatRupees } from '@/engine/prosCons';
import { t } from '@/i18n';
import { color, ease, looks } from '@/theme';

import { Count } from './Count';
import { moneyText } from './PlaceCard';
import { tight, Txt } from './Txt';

interface Props {
  cost: number;
  budget: number;
  note?: string;
  /** The price is somewhere else on the screen, so only the budget shows. */
  hidePrice?: boolean;
}

/** What the trip costs, and how much of the budget that is. */
export function BudgetBar({ cost, budget, note, hidePrice = false }: Props) {
  const share = Math.min(1, cost / budget);
  const isOver = cost > budget;
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withTiming(share, { duration: 700, easing: ease }));
  }, [share, shown]);
  const style = useAnimatedStyle(() => ({ width: `${shown.get() * 100}%` }));

  return (
    <View accessibilityLiveRegion="polite" style={styles.all}>
      {!hidePrice && (
        <View style={styles.cost}>
          <Count value={cost} format={formatRupees} weight="bold" style={styles.big} />
          <Txt tone="soft">per person</Txt>
        </View>
      )}
      <View style={styles.numbers}>
        <Txt weight="bold" tone={isOver ? 'red' : 'accent'} style={styles.tabular}>
          {moneyText(budget - cost)}
        </Txt>
        <Txt size="small" tone="soft" style={styles.tabular}>
          {t('of {budget} each', { budget: formatRupees(budget) })}
        </Txt>
      </View>
      <View aria-hidden style={styles.track}>
        <Animated.View style={[styles.used, isOver && styles.over, style]} />
      </View>
      {note && (
        <Txt size="small" tone="soft">
          {note}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 8 },
  numbers: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  cost: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  big: { ...tight(42, 48), letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  tabular: { fontVariant: ['tabular-nums'] },
  track: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: looks.paper.line,
  },
  used: { height: 10, borderRadius: 5, backgroundColor: color.green },
  over: { backgroundColor: looks.paper.red },
});
