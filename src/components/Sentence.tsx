import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { t } from '@/i18n';
import { ease } from '@/theme';

import { useLook } from './Look';
import { Options } from './Options';
import type { Option } from './Options';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { roomForHindi, textStyle, Txt } from './Txt';

export type SentenceSize = 'display' | 'title';

/**
 * The search form is a sentence, and the coloured words are the inputs. The text says where they
 * stand: "Goa for {days} in {month}". Another language can put them in another order.
 */
export function Sentence(props: {
  text: string;
  blanks: Readonly<Record<string, ReactNode>>;
  size?: SentenceSize;
}) {
  const { text, blanks, size = 'display' } = props;
  return (
    <View style={styles.sentence}>
      {t(text)
        .split(/\{(\w+)\}/)
        .map((part, index) => {
          // Every second part is the name of a blank.
          if (index % 2 === 1) return <Fragment key={part}>{blanks[part]}</Fragment>;
          const words = part.trim();
          return words === '' ? null : (
            <Txt key={words + index} size={size} weight="bold">
              {words}
            </Txt>
          );
        })}
    </View>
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
    <Tap onPress={onPress} accessibilityLabel={`${t(title)} ${t(text)}. ${t('Change')}`}>
      <Animated.Text
        key={text}
        entering={FadeInDown.duration(360).easing(ease)}
        style={roomForHindi(textStyle(look, { size, weight: 'bold', tone: 'accent' }))}
      >
        {t(text)}
      </Animated.Text>
      <View style={[styles.underline, { backgroundColor: look.accent }]} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  sentence: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 4 },
  underline: { height: 2, opacity: 0.45 },
});
