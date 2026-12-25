import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { color, ease } from '@/theme';

import { Options } from './Options';
import type { Option } from './Options';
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

interface Props<T> {
  /** The question at the top of the sheet. */
  title: string;
  options: readonly Option<T>[];
  /** null or a value that is not in the list shows the placeholder. */
  selected: T | null;
  placeholder?: string;
  onSelect: (value: T) => void;
  columns?: 1 | 2 | 3;
}

export function Blank<T extends string | number | null>(props: Props<T>) {
  const { title, options, selected, placeholder, onSelect, columns = 1 } = props;
  const [open, setOpen] = useState(false);
  const current = options.find(({ value }) => value === selected);
  const text = current ? (current.inSentence ?? current.name) : (placeholder ?? '');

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
        <Options
          label={title}
          options={options}
          selected={current?.value}
          columns={columns}
          onSelect={(value) => {
            onSelect(value);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  sentence: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 4 },
  underline: { height: 2, backgroundColor: color.green, opacity: 0.25 },
});
