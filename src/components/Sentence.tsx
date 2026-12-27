import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ease } from '@/theme';

import { useLook } from './Look';
import { Options } from './Options';
import type { Option } from './Options';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { textStyle, Txt } from './Txt';

/** The search form is a sentence. The coloured words are the inputs. */
export function Sentence({ children }: { children: ReactNode }) {
  return <View style={styles.sentence}>{children}</View>;
}

export type SentenceSize = 'display' | 'title';

interface WordsProps {
  children: string;
  size?: SentenceSize;
}

export function Words({ children, size = 'display' }: WordsProps) {
  return (
    <Txt size={size} weight="bold">
      {children}
    </Txt>
  );
}

interface Props<T> {
  /** The question at the top of the sheet. */
  title: string;
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  columns?: 1 | 2 | 3;
  size?: SentenceSize;
}

export function Blank<T extends string | number | null>(props: Props<T>) {
  const { title, options, selected, onSelect, columns = 1, size } = props;
  const [open, setOpen] = useState(false);
  const current = options.find(({ value }) => value === selected);

  return (
    <>
      <BlankWord
        title={title}
        size={size}
        text={current ? (current.inSentence ?? current.name) : ''}
        onPress={() => setOpen(true)}
      />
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

/** A word that can change. */
export function BlankWord(props: {
  title: string;
  text: string;
  size?: SentenceSize;
  onPress: () => void;
}) {
  const { title, text, size = 'display', onPress } = props;
  const look = useLook();
  return (
    <Tap onPress={onPress} accessibilityLabel={`${title} ${text}. Change`}>
      <Animated.Text
        key={text}
        entering={FadeInDown.duration(360).easing(ease)}
        style={textStyle(look, { size, weight: 'bold', tone: 'accent' })}
      >
        {text}
      </Animated.Text>
      <View style={[styles.underline, { backgroundColor: look.accent }]} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  sentence: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 4 },
  underline: { height: 2, opacity: 0.45 },
});
