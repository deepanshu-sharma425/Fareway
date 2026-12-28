import { useRef } from 'react';
import type { ComponentRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import type { Photo } from '@/data/photos';
import { t } from '@/i18n';
import { color, ease, looks, WIDE } from '@/theme';

import { leaveFrom } from './photoMove';
import { Picture } from './Picture';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props<T> {
  /** The question, for screen readers. */
  label: string;
  options: readonly { value: T; name: string; photo: Photo }[];
  /** The chosen ones. Without it, each photo opens a page of its own. */
  selected?: readonly T[];
  onSelect: (value: T) => void;
}

/** A few photos to choose from. The name is cut out of the photo like a small sign. */
export function PhotoTiles<T extends string>(props: Props<T>) {
  const { label, options, selected, onSelect } = props;
  const isWide = useWindowDimensions().width >= WIDE;
  return (
    <View role={selected ? 'group' : 'list'} accessibilityLabel={t(label)} style={styles.tiles}>
      {options.map(({ value, name, photo }, index) => {
        const isSelected = selected?.includes(value) ?? false;
        return (
          <Animated.View
            key={value}
            entering={FadeInDown.duration(460)
              .delay(80 + Math.min(index, 8) * 50)
              .easing(ease)}
            style={[styles.cell, isWide && styles.third]}
          >
            <Tile
              name={name}
              photo={photo}
              isSelected={selected && isSelected}
              onPress={() => onSelect(value)}
            />
          </Animated.View>
        );
      })}
    </View>
  );
}

interface TileProps {
  name: string;
  photo: Photo;
  /** undefined when the photo opens a page. */
  isSelected?: boolean;
  onPress: () => void;
}

function Tile({ name, photo, isSelected, onPress }: TileProps) {
  const isLink = isSelected === undefined;
  /** The page that it opens starts its photo where this one is. */
  const ref = useRef<ComponentRef<typeof View>>(null);
  const measure = () =>
    ref.current?.measureInWindow((x, y, width, height) =>
      leaveFrom(photo, { x, y, width, height }),
    );
  return (
    <Tap
      accessibilityRole={isLink ? 'link' : 'checkbox'}
      accessibilityLabel={name}
      aria-checked={isSelected}
      onPressIn={isLink ? measure : undefined}
      onPress={onPress}
    >
      <View ref={ref}>
        <Picture photo={photo} style={styles.photo} />
      </View>
      <Name name={name} isSelected={isSelected ?? false} />
    </Tap>
  );
}

/** The yellow of a chosen name slides in from the left. */
function Name({ name, isSelected }: { name: string; isSelected: boolean }) {
  const paint = useAnimatedStyle(() => ({
    transform: [{ scaleX: withTiming(isSelected ? 1 : 0, { duration: 260, easing: ease }) }],
  }));
  return (
    <View style={styles.name}>
      <Animated.View style={[styles.paint, paint]} />
      <Txt weight="bold" style={[styles.nameText, isSelected && styles.onChosen]}>
        {name}
      </Txt>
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
    paddingRight: 12,
    paddingBottom: 6,
    backgroundColor: color.green,
  },
  /** Two words fit next to each other on the smallest phones too. */
  nameText: { fontSize: 16, lineHeight: 23 },
  paint: {
    ...StyleSheet.absoluteFill,
    left: -10,
    backgroundColor: color.yellow,
    transformOrigin: 'left',
  },
  onChosen: { color: looks.paper.ink },
});
