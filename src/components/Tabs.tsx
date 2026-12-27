import { useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { color, ease, GUTTER, looks } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props<T> {
  tabs: readonly { value: T; name: string; detail?: string; icon?: ReactNode }[];
  selected: T;
  onSelect: (value: T) => void;
}

/** Words with one line that slides to the selected word. They scroll when the screen is narrow. */
export function Tabs<T extends string | null>({ tabs, selected, onSelect }: Props<T>) {
  const [places, setPlaces] = useState<Record<string, { x: number; width: number }>>({});
  const target = places[String(selected)];
  const move = { duration: 380, easing: ease };

  const lineStyle = useAnimatedStyle(() => ({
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
        {tabs.map(({ value, name, detail, icon }) => (
          <Tap
            key={String(value)}
            accessibilityRole="tab"
            aria-selected={value === selected}
            onPress={() => onSelect(value)}
            onLayout={({ nativeEvent: { layout } }) =>
              setPlaces((known) => ({
                ...known,
                [String(value)]: { x: layout.x, width: layout.width },
              }))
            }
            style={styles.tab}
          >
            {icon}
            <Txt weight="bold" tone={value === selected ? 'ink' : 'soft'}>
              {name}
            </Txt>
            {detail && (
              <Txt size="small" tone="soft" style={styles.detail}>
                {detail}
              </Txt>
            )}
          </Tap>
        ))}
        <Animated.View style={[styles.line, lineStyle]} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The tabs scroll to the edge of the screen, not to the edge of the text.
  edge: { marginHorizontal: -GUTTER, flexGrow: 0 },
  scroll: { flexGrow: 1, paddingHorizontal: GUTTER },
  tabs: {
    flexGrow: 1,
    flexDirection: 'row',
    gap: 28,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  tab: { minHeight: 48, paddingVertical: 10, justifyContent: 'center' },
  detail: { fontVariant: ['tabular-nums'] },
  line: { position: 'absolute', bottom: 0, left: 0, height: 4, backgroundColor: color.yellow },
});
