import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { t } from '@/i18n';
import { color, ease } from '@/theme';

import { Arrow } from './Arrow';
import { useLook } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

export interface Option<T> {
  value: T;
  name: string;
  /** How the option reads inside the sentence, if that is different. */
  inSentence?: string;
  /** More about the option, in a softer colour. */
  detail?: string;
  icon?: ReactNode;
}

interface Props<T> {
  /** The question, for screen readers. */
  label: string;
  options: readonly Option<T>[];
  /** undefined when nothing is chosen yet. */
  selected?: T;
  onSelect: (value: T) => void;
  columns?: 1 | 2 | 3 | 4;
  /** Large words that lead to the next page, for a page that asks only this. */
  large?: boolean;
}

/** One choice from a few. The chosen one has the yellow dot. */
export function Options<T extends string | number | null>(props: Props<T>) {
  const { label, options, selected, onSelect, columns = 1, large = false } = props;
  const look = useLook();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t(label)} style={styles.options}>
      {options.map(({ value, icon, ...option }, index) => {
        const name = t(option.name);
        const detail = option.detail && t(option.detail);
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
              accessibilityLabel={detail ? `${name}, ${detail}` : name}
              aria-checked={isSelected}
              onPress={() => onSelect(value)}
              style={[styles.option, large && [styles.large, { borderBottomColor: look.line }]]}
            >
              {icon}
              <Txt
                size={large ? 'title' : 'body'}
                weight={isSelected || large ? 'bold' : 'regular'}
                tone={isSelected ? 'accent' : 'ink'}
                style={[styles.name, !large && styles.small]}
              >
                {name}
                {detail && columns === 1 && (
                  <Txt size={large ? 'body' : 'small'} tone="soft">
                    {'  '}
                    {detail}
                  </Txt>
                )}
                {detail && columns > 1 && (
                  <Txt size="small" tone="soft">
                    {'\n'}
                    {detail}
                  </Txt>
                )}
              </Txt>
              {isSelected && <ChosenDot />}
              {large && columns === 1 && (
                <View style={styles.arrow}>
                  <Arrow to="right" tint={isSelected ? look.accent : look.soft} />
                </View>
              )}
            </Tap>
          </Animated.View>
        );
      })}
    </View>
  );
}

export function ChosenDot() {
  return <Animated.View entering={ZoomIn.duration(260).easing(ease)} style={styles.dot} />;
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  large: { minHeight: 68, paddingVertical: 12, borderBottomWidth: 1.5 },
  name: { flexShrink: 1 },
  small: { fontSize: 20, lineHeight: 28 },
  arrow: { marginLeft: 'auto' },
  dot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: color.yellow },
});
