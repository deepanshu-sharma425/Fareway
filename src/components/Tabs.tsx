import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { color, ease } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props<T> {
  tabs: readonly { value: T; name: string }[];
  selected: T;
  onSelect: (value: T) => void;
}

/** Words with one line that slides to the selected word. */
export function Tabs<T extends string>({ tabs, selected, onSelect }: Props<T>) {
  const [places, setPlaces] = useState<Record<string, { x: number; width: number }>>({});
  const target = places[selected];
  const move = { duration: 380, easing: ease };

  const lineStyle = useAnimatedStyle(() => ({
    width: withTiming(target?.width ?? 0, move),
    transform: [{ translateX: withTiming(target?.x ?? 0, move) }],
  }));

  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {tabs.map(({ value, name }) => (
        <Tap
          key={value}
          accessibilityRole="tab"
          aria-selected={value === selected}
          onPress={() => onSelect(value)}
          onLayout={({ nativeEvent: { layout } }) =>
            setPlaces((known) => ({ ...known, [value]: { x: layout.x, width: layout.width } }))
          }
          style={styles.tab}
        >
          <Txt weight="medium" tone={value === selected ? 'ink' : 'soft'}>
            {name}
          </Txt>
        </Tap>
      ))}
      <Animated.View style={[styles.line, lineStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: 24,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  tab: { height: 48, justifyContent: 'center' },
  line: { position: 'absolute', bottom: -1, left: 0, height: 2, backgroundColor: color.green },
});
