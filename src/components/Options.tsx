import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { t } from '@/i18n';
import { color, ease, radius } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useLook } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

export interface Option<T> {
  value: T;
  name: string;
  /** The whole name for screen readers, when there is only room for a short one. */
  fullName?: string;
  /** How the option reads on a chip, if that is different. */
  inSentence?: string;
  /** More about the option, in a softer colour. */
  detail?: string;
  icon?: IconName | ReactNode;
  /** 0 to 1. A small bar that compares the options. */
  share?: number;
}

type Columns = 1 | 2 | 3 | 4;

type Props<T> = {
  /** The question, for screen readers. */
  label: string;
  options: readonly Option<T>[];
  onSelect: (value: T) => void;
  columns?: Columns;
  /** Tiles that lead to the next page, for a page that asks only this. */
  large?: boolean;
} & (
  | {
      many?: false;
      /** undefined when nothing is chosen yet. */
      selected?: T;
    }
  | { many: true; selected: readonly T[] }
);

/** A few choices, each on a tile of its own. */
export function Options<T extends string | number | null>(props: Props<T>) {
  const { label, options, onSelect, columns = 1, large = false } = props;
  const chosen = props.many ? props.selected : [props.selected];
  return (
    <View
      role={props.many ? 'group' : 'radiogroup'}
      accessibilityLabel={t(label)}
      style={styles.options}
    >
      {options.map((option, index) => (
        <Animated.View
          key={String(option.value)}
          entering={
            large
              ? FadeInDown.duration(420)
                  .delay(60 + Math.floor(index / columns) * 45)
                  .easing(ease)
              : undefined
          }
          style={[styles.cell, { width: `${100 / columns}%` }]}
        >
          <Tile
            option={option}
            columns={columns}
            large={large}
            isMany={props.many}
            isSelected={chosen.includes(option.value)}
            onPress={() => onSelect(option.value)}
          />
        </Animated.View>
      ))}
    </View>
  );
}

interface TileProps<T> {
  option: Option<T>;
  columns: Columns;
  large: boolean;
  isMany?: boolean;
  isSelected: boolean;
  onPress: () => void;
}

function Tile<T>({ option, columns, large, isMany, isSelected, onPress }: TileProps<T>) {
  const look = useLook();
  const { icon, share } = option;
  const name = t(option.name);
  const detail = option.detail && t(option.detail);
  const spoken = t(option.fullName ?? option.name);
  const isRow = columns === 1;
  const isNumber = !icon && !detail && !isRow;
  return (
    <Tap
      accessibilityRole={isMany ? 'checkbox' : 'radio'}
      accessibilityLabel={detail ? `${spoken}, ${detail}` : spoken}
      aria-checked={isSelected}
      onPress={onPress}
      style={[
        styles.tile,
        isRow ? styles.row : styles.block,
        large && (isRow ? styles.largeRow : styles.largeBlock),
        isNumber && styles.number,
        {
          backgroundColor: isSelected ? look.chosen : look.surface,
          borderColor: isSelected ? look.accent : look.line,
          borderWidth: isSelected ? 2 : 1,
        },
      ]}
    >
      {typeof icon === 'string' ? (
        <Icon name={icon as IconName} tint={look.accent} size={24} />
      ) : (
        icon
      )}
      <View style={isRow && styles.texts}>
        <Txt weight={large || isSelected ? 'bold' : 'semibold'} style={large && styles.largeName}>
          {name}
        </Txt>
        {detail && (
          <Txt size="small" tone="soft">
            {detail}
          </Txt>
        )}
      </View>
      {share !== undefined && (
        <View style={[styles.track, { backgroundColor: look.line }]}>
          <View
            style={[styles.share, { width: `${share * 100}%`, backgroundColor: look.accent }]}
          />
        </View>
      )}
      {isRow && isSelected && <ChosenMark />}
      {isRow && large && !isSelected && <Icon name="chevronRight" size={20} tint={look.soft} />}
    </Tap>
  );
}

/** A tick on yellow: this one is chosen. */
export function ChosenMark({ size = 24 }: { size?: number }) {
  return (
    <Animated.View
      entering={ZoomIn.duration(260).easing(ease)}
      style={[styles.mark, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Icon name="check" size={size * 0.62} tint={color.ink} />
    </Animated.View>
  );
}

const GAP = 10;

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', margin: -GAP / 2 },
  cell: { padding: GAP / 2 },
  tile: { borderRadius: radius.tile },
  row: {
    minHeight: 56,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  largeRow: { minHeight: 74, paddingVertical: 14 },
  block: {
    flexGrow: 1,
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
    gap: 6,
  },
  largeBlock: { minHeight: 78 },
  number: { alignItems: 'center' },
  texts: { flex: 1 },
  largeName: { fontSize: 20, lineHeight: 27, letterSpacing: -0.2 },
  track: { height: 5, borderRadius: 2.5, overflow: 'hidden' },
  share: { height: 5, borderRadius: 2.5 },
  mark: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.yellow },
});
