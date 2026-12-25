import { StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { color, ease } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export interface Option<T> {
  value: T;
  name: string;
  /** How the option reads inside the sentence, if that is different. */
  inSentence?: string;
  icon?: ReactNode;
}

interface Props<T> {
  /** The question, for screen readers. */
  label: string;
  options: readonly Option<T>[];
  /** undefined when nothing is chosen yet. */
  selected: T | undefined;
  onSelect: (value: T) => void;
  columns?: 1 | 2 | 3;
  /** Large words with room around them, for a screen that asks only this. */
  large?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** One choice from a few. The chosen one is green and has the yellow dot. */
export function Options<T extends string | number | null>(props: Props<T>) {
  const { label, options, selected, onSelect, columns = 1, large = false, style } = props;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.options, style]}>
      {options.map(({ value, name, icon }, index) => {
        const isSelected = value === selected;
        return (
          <Animated.View
            key={String(value)}
            entering={
              large
                ? FadeInDown.duration(420)
                    .delay(80 + Math.floor(index / columns) * 45)
                    .easing(ease)
                : undefined
            }
            style={{ width: `${100 / columns}%` }}
          >
            <Tap
              accessibilityRole="radio"
              aria-checked={isSelected}
              onPress={() => onSelect(value)}
              style={[styles.option, large && styles.large]}
            >
              {icon}
              <Txt
                size={large ? 'title' : 'body'}
                weight={isSelected ? 'semibold' : 'regular'}
                tone={isSelected ? 'green' : 'ink'}
                style={!large && styles.text}
              >
                {name}
              </Txt>
              {isSelected && <View style={styles.dot} />}
            </Tap>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  large: { minHeight: 64, borderBottomWidth: 1, borderBottomColor: color.line },
  text: { fontSize: 20, lineHeight: 28 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.yellow },
});
