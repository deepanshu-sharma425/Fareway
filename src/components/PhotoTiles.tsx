import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Photo } from '@/data/photos';
import { color, ease, looks, WIDE } from '@/theme';

import { Picture } from './Picture';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props<T> {
  /** The question, for screen readers. */
  label: string;
  options: readonly { value: T; name: string; photo: Photo }[];
  selected?: T;
  onSelect: (value: T) => void;
  /** Each photo opens a page of its own, so none of them can be the chosen one. */
  areLinks?: boolean;
}

/** One choice from a few photos. The name is cut out of the photo like a small sign. */
export function PhotoTiles<T extends string | null>(props: Props<T>) {
  const { label, options, selected, onSelect, areLinks = false } = props;
  const isWide = useWindowDimensions().width >= WIDE;
  return (
    <View
      accessibilityRole={areLinks ? 'list' : 'radiogroup'}
      accessibilityLabel={label}
      style={styles.tiles}
    >
      {options.map(({ value, name, photo }, index) => {
        const isSelected = value === selected;
        return (
          <Animated.View
            key={String(value)}
            entering={FadeInDown.duration(460)
              .delay(80 + Math.min(index, 8) * 50)
              .easing(ease)}
            style={[styles.cell, isWide && styles.third]}
          >
            <Tap
              accessibilityRole={areLinks ? 'link' : 'radio'}
              accessibilityLabel={name}
              aria-checked={areLinks ? undefined : isSelected}
              onPress={() => onSelect(value)}
            >
              <Picture photo={photo} style={styles.photo} />
              <View style={[styles.name, isSelected && styles.chosen]}>
                <Txt weight="bold" style={[styles.nameText, isSelected && styles.onChosen]}>
                  {name}
                </Txt>
              </View>
            </Tap>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, rowGap: 14 },
  cell: { width: '50%', paddingHorizontal: 6 },
  third: { width: '33.333%' },
  photo: { aspectRatio: 4 / 3 },
  name: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: -22,
    paddingTop: 7,
    paddingRight: 10,
    paddingBottom: 6,
    backgroundColor: color.green,
  },
  /** Two words fit next to each other on the smallest phones too. */
  nameText: { fontSize: 16, lineHeight: 23 },
  chosen: { paddingLeft: 12, backgroundColor: color.yellow },
  onChosen: { color: looks.paper.ink },
});
