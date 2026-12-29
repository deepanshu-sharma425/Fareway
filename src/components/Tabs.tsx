import { useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { color, ease, GUTTER, looks, radius } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props<T> {
  tabs: readonly { value: T; name: string; icon?: (isSelected: boolean) => ReactNode }[];
  selected: T;
  onSelect: (value: T) => void;
}

const move = { duration: 340, easing: ease };

/** Small buttons in one row. The green moves to the selected one, and the row scrolls. */
export function Tabs<T extends string | null>({ tabs, selected, onSelect }: Props<T>) {
  const [places, setPlaces] = useState<Record<string, { x: number; width: number }>>({});
  const target = places[String(selected)];
  const isKnown = target !== undefined;
  const markStyle = useAnimatedStyle(() => ({
    opacity: isKnown ? 1 : 0,
    width: withTiming(target?.width ?? 0, move),
    transform: [{ translateX: withTiming(target?.x ?? 0, move) }],
  }));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.edge}
      contentContainerStyle={styles.scroll}
    >
      <View accessibilityRole="tablist" style={styles.tabs}>
        <Animated.View style={[styles.mark, markStyle]} />
        {tabs.map(({ value, name, icon }) => {
          const isSelected = value === selected;
          return (
            <Tap
              key={String(value)}
              accessibilityRole="tab"
              accessibilityLabel={name}
              aria-selected={isSelected}
              onPress={() => onSelect(value)}
              onLayout={({ nativeEvent: { layout } }) =>
                setPlaces((known) => ({
                  ...known,
                  [String(value)]: { x: layout.x, width: layout.width },
                }))
              }
              style={[styles.tab, !isSelected && styles.edgeLine]}
            >
              {icon?.(isSelected)}
              <Txt weight="semibold" style={isSelected && styles.onMark}>
                {name}
              </Txt>
            </Tap>
          );
        })}
      </View>
    </ScrollView>
  );
}

interface SegmentsProps<T> {
  /** The question, for screen readers. */
  label: string;
  options: readonly { value: T; name: string; detail?: string }[];
  selected: T;
  onSelect: (value: T) => void;
}

/** Two or three choices that belong together, next to each other. All of them can be seen. */
export function Segments<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: SegmentsProps<T>) {
  const [width, setWidth] = useState(0);
  const each = width / options.length;
  const at = options.findIndex(({ value }) => value === selected) * each;
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(at, move) }],
  }));
  return (
    <View style={styles.segments}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={styles.inside}
      >
        {width > 0 && <Animated.View style={[styles.thumb, { width: each }, thumbStyle]} />}
        {options.map(({ value, name, detail }) => {
          const isSelected = value === selected;
          return (
            <Tap
              key={value}
              accessibilityRole="radio"
              aria-checked={isSelected}
              onPress={() => onSelect(value)}
              style={styles.segment}
            >
              <Txt weight="bold" tone={isSelected ? 'accent' : 'ink'} style={styles.center}>
                {name}
              </Txt>
              {detail && (
                <Txt size="small" tone="soft" style={[styles.center, styles.detail]}>
                  {detail}
                </Txt>
              )}
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The tabs scroll to the edge of the screen, not to the edge of the text.
  edge: { marginHorizontal: -GUTTER, flexGrow: 0 },
  scroll: { paddingHorizontal: GUTTER },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    height: 44,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radius.control,
  },
  edgeLine: { borderColor: looks.paper.line },
  mark: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 44,
    borderRadius: radius.control,
    backgroundColor: color.green,
  },
  onMark: { color: color.white },
  segments: { padding: 4, borderRadius: radius.tile, backgroundColor: looks.paper.surface },
  inside: { flexDirection: 'row' },
  segment: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.control,
    backgroundColor: color.white,
    boxShadow: '0 2px 8px rgba(10, 40, 26, 0.14)',
  },
  center: { textAlign: 'center' },
  detail: { fontSize: 14, lineHeight: 19, fontVariant: ['tabular-nums'] },
});
