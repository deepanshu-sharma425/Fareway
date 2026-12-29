import { useRef } from 'react';
import type { ComponentRef } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import type { Photo } from '@/data/photos';
import { t } from '@/i18n';
import { color, ease, GUTTER, radius, WIDE } from '@/theme';

import { OnSign } from './Look';
import { ChosenMark } from './Options';
import { leaveFrom } from './photoMove';
import { Picture } from './Picture';
import { Shade } from './Shade';
import { Tap } from './Tap';
import { Txt } from './Txt';

export interface PhotoOption<T> {
  value: T;
  name: string;
  /** In smaller letters below the name. */
  detail?: string;
  photo: Photo;
}

interface Props<T> {
  /** The question, for screen readers. */
  label: string;
  options: readonly PhotoOption<T>[];
  /** The chosen ones. Without it, each photo opens a page of its own. */
  selected?: readonly T[];
  /** One wide photo below the other, for two or three answers. */
  isWide?: boolean;
  onSelect: (value: T) => void;
}

/** Photos to choose from, with the name on the photo. */
export function PhotoTiles<T extends string>(props: Props<T>) {
  const { label, options, selected, isWide: isBand = false, onSelect } = props;
  const isWide = useWindowDimensions().width >= WIDE;
  return (
    <View role={selected ? 'group' : 'list'} accessibilityLabel={t(label)} style={styles.tiles}>
      {options.map((option, index) => (
        <Animated.View
          key={option.value}
          entering={FadeInDown.duration(460)
            .delay(60 + Math.min(index, 8) * 40)
            .easing(ease)}
          style={[
            styles.cell,
            isBand ? styles.whole : isWide && (selected ? styles.third : styles.quarter),
          ]}
        >
          <Tile
            option={option}
            isSelected={selected?.includes(option.value)}
            onPress={() => onSelect(option.value)}
            style={isBand ? styles.band : selected ? styles.low : styles.high}
          />
        </Animated.View>
      ))}
    </View>
  );
}

const CARD = 168;
const GAP = 12;

/** One row of photos that goes on past the edge. Only the photos near the screen are loaded. */
export function PhotoRow<T extends string>({
  label,
  options,
  onSelect,
}: Omit<Props<T>, 'selected' | 'isWide'>) {
  return (
    <FlatList
      horizontal
      role="list"
      accessibilityLabel={t(label)}
      data={options}
      keyExtractor={({ value }) => value}
      renderItem={({ item }) => (
        <Tile option={item} onPress={() => onSelect(item.value)} style={styles.card} />
      )}
      initialNumToRender={3}
      windowSize={3}
      maxToRenderPerBatch={3}
      getItemLayout={(_, index) => ({
        length: CARD + GAP,
        offset: GUTTER + index * (CARD + GAP),
        index,
      })}
      snapToInterval={CARD + GAP}
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.rowInside}
    />
  );
}

interface TileProps {
  option: PhotoOption<string>;
  /** undefined when the photo opens a page. */
  isSelected?: boolean;
  onPress: () => void;
  style: object;
}

function Tile({ option, isSelected, onPress, style }: TileProps) {
  const { name, detail, photo } = option;
  const isLink = isSelected === undefined;
  /** The page that it opens starts its photo where this one is. */
  const ref = useRef<ComponentRef<typeof View>>(null);
  const measure = () =>
    ref.current?.measureInWindow((x, y, width, height) =>
      leaveFrom(photo, { x, y, width, height }),
    );
  const ring = useAnimatedStyle(() => ({
    opacity: withTiming(isSelected ? 1 : 0, { duration: 200, easing: ease }),
  }));
  return (
    <Tap
      accessibilityRole={isLink ? 'link' : 'checkbox'}
      accessibilityLabel={detail ? `${t(name)}, ${t(detail)}` : name}
      aria-checked={isSelected}
      onPressIn={isLink ? measure : undefined}
      onPress={onPress}
    >
      <View ref={ref} style={[styles.photo, style]}>
        <Picture photo={photo} style={StyleSheet.absoluteFill} />
        <Shade at="bottom" />
        <OnSign>
          <View style={styles.name}>
            {/* Two words fit next to each other on the smallest phones too. */}
            <Txt weight="bold" style={styles.nameText}>
              {name}
            </Txt>
            {detail && (
              <Txt size="small" numberOfLines={1} style={styles.detail}>
                {detail}
              </Txt>
            )}
          </View>
        </OnSign>
        {!isLink && <Animated.View style={[styles.ring, ring]} />}
        {isSelected && (
          <View style={styles.mark}>
            <ChosenMark size={28} />
          </View>
        )}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -GAP / 2, rowGap: GAP },
  cell: { width: '50%', paddingHorizontal: GAP / 2 },
  third: { width: '33.333%' },
  quarter: { width: '25%' },
  photo: { overflow: 'hidden', borderRadius: radius.photo, justifyContent: 'flex-end' },
  whole: { width: '100%' },
  band: { height: 144 },
  low: { aspectRatio: 4 / 3 },
  high: { aspectRatio: 1 },
  card: { width: CARD, height: 212 },
  row: { marginHorizontal: -GUTTER, flexGrow: 0 },
  rowInside: { paddingHorizontal: GUTTER, gap: GAP },
  name: { paddingHorizontal: 14, paddingBottom: 12 },
  nameText: { fontSize: 17, lineHeight: 22 },
  detail: { lineHeight: 19 },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: 3,
    borderColor: color.yellow,
    borderRadius: radius.photo,
    pointerEvents: 'none',
  },
  mark: { position: 'absolute', top: 10, right: 10 },
});
