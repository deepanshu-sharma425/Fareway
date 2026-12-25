import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { color, ease } from '@/theme';

import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { textStyle, Txt } from './Txt';

/** The search form is a sentence. The green words are the inputs. */
export function Sentence({ children }: { children: ReactNode }) {
  return <View style={styles.sentence}>{children}</View>;
}

export function Words({ children }: { children: string }) {
  return (
    <Txt size="display" weight="medium">
      {children}
    </Txt>
  );
}

export interface Option<T> {
  value: T;
  name: string;
  /** How the option reads inside the sentence, if that is different. */
  inSentence?: string;
}

interface Props<T> {
  /** The question at the top of the sheet. */
  title: string;
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  columns?: 1 | 2 | 3;
}

export function Blank<T extends string | number | null>(props: Props<T>) {
  const { title, options, selected, onSelect, columns = 1 } = props;
  const [open, setOpen] = useState(false);
  const current = options.find(({ value }) => value === selected) ?? options[0];
  const text = current.inSentence ?? current.name;

  return (
    <>
      <Tap onPress={() => setOpen(true)} accessibilityLabel={`${title} ${text}. Change`}>
        <Animated.Text
          key={text}
          entering={FadeInDown.duration(360).easing(ease)}
          style={[textStyle({ size: 'display', weight: 'medium', tone: 'green' })]}
        >
          {text}
        </Animated.Text>
        <View style={styles.underline} />
      </Tap>
      <Sheet open={open} title={title} onClose={() => setOpen(false)}>
        <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.options}>
          {options.map(({ value, name }) => {
            const isSelected = value === current.value;
            return (
              <Tap
                key={String(value)}
                accessibilityRole="radio"
                aria-checked={isSelected}
                onPress={() => {
                  onSelect(value);
                  setOpen(false);
                }}
                style={[styles.option, { width: `${100 / columns}%` }]}
              >
                <Txt
                  weight={isSelected ? 'semibold' : 'regular'}
                  tone={isSelected ? 'green' : 'ink'}
                  style={styles.optionText}
                >
                  {name}
                </Txt>
                {isSelected && <View style={styles.dot} />}
              </Tap>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  sentence: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 4 },
  underline: { height: 2, backgroundColor: color.green, opacity: 0.25 },
  options: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10 },
  optionText: { fontSize: 20, lineHeight: 28 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.yellow },
});
