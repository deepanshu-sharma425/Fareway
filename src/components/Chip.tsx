import { useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { t } from '@/i18n';
import { ease, GUTTER, radius, WIDE } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useLook } from './Look';
import { Options } from './Options';
import type { Option } from './Options';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Txt } from './Txt';

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One answer as a small button. A tap changes it. */
export function Chip({
  title,
  text,
  icon,
  onPress,
}: {
  /** The question, for screen readers. */
  title: string;
  text: string;
  /** Says what the answer is about. */
  icon?: IconName;
  onPress: () => void;
}) {
  const look = useLook();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={`${t(title)} ${t(text)}. ${t('Change')}`}
      style={[styles.chip, { backgroundColor: look.surface }]}
    >
      {icon && <Icon name={icon} size={18} tint={look.accent} />}
      <Animated.View key={text} entering={FadeIn.duration(260).easing(ease)}>
        <Txt weight="semibold" numberOfLines={1} style={styles.text}>
          {capital(t(text))}
        </Txt>
      </Animated.View>
      <Icon name="chevronDown" size={16} tint={look.accent} />
    </Tap>
  );
}

interface ChoiceProps<T> {
  title: string;
  icon?: IconName;
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  columns?: 1 | 2 | 3 | 4;
}

/** A chip that opens a few options. */
export function ChoiceChip<T extends string | number | null>(props: ChoiceProps<T>) {
  const { title, icon, options, selected, onSelect, columns = 1 } = props;
  const [open, setOpen] = useState(false);
  const current = options.find(({ value }) => value === selected);
  return (
    <>
      <Chip
        title={title}
        icon={icon}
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

/** All answers in one row. On a phone it scrolls to the edge of the screen. */
export function Chips({ children }: { children: ReactNode }) {
  const isWide = useWindowDimensions().width >= WIDE;
  if (isWide) return <View style={[styles.row, styles.wrap]}>{children}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.edge}
      contentContainerStyle={[styles.row, styles.scroll]}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 44,
    paddingLeft: 14,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.control,
  },
  text: { fontSize: 16, lineHeight: 22, maxWidth: 220 },
  row: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  edge: { marginHorizontal: -GUTTER, flexGrow: 0 },
  scroll: { paddingHorizontal: GUTTER },
});
