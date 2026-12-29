import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { hasServer } from '@/lib/server';
import { BAR, color, ease, looks, TABS, WIDE } from '@/theme';

import { goHome } from './goHome';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { OnPaper, OnSign } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

type Path = '/' | '/compare' | '/saved';

const ALL: { path: Path; name: string; icon: IconName }[] = [
  { path: '/', name: 'Plan', icon: 'home' },
  { path: '/compare', name: 'Explore', icon: 'compass' },
  { path: '/saved', name: 'Saved', icon: 'heart' },
];
/** Saved trips belong to an account. */
const tabs = ALL.filter(({ path }) => hasServer || path !== '/saved');

function open(path: Path, now: string) {
  if (path === now) return;
  if (path === '/') goHome();
  // The first page stays below, so the back button always leads to it.
  else if (now === '/') router.push(path);
  else router.replace(path);
}

/** The three main pages. At the bottom of a phone, near the thumb, and in the top bar on a computer. */
export function TabBar() {
  const now = usePathname();
  const isWide = useWindowDimensions().width >= WIDE;
  if (!tabs.some(({ path }) => path === now)) return null;
  return isWide ? <TopTabs now={now} /> : <BottomTabs now={now} />;
}

const MARK = 60;
const move = { duration: 380, easing: ease };

function BottomTabs({ now }: { now: string }) {
  const { bottom } = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const each = width / tabs.length;
  const at = tabs.findIndex(({ path }) => path === now) * each + (each - MARK) / 2;
  const markStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(at, move) }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.duration(360).easing(ease)}
      exiting={FadeOutDown.duration(180)}
      style={[styles.bottom, { height: TABS + bottom, paddingBottom: bottom }]}
    >
      <OnPaper>
        <View
          accessibilityRole="tablist"
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
          style={styles.row}
        >
          {width > 0 && <Animated.View style={[styles.mark, markStyle]} />}
          {tabs.map(({ path, name, icon }) => {
            const isOpen = path === now;
            return (
              <Tap
                key={path}
                accessibilityRole="tab"
                accessibilityLabel={name}
                aria-selected={isOpen}
                onPress={() => open(path, now)}
                style={styles.tab}
              >
                <View style={styles.icon}>
                  <Icon
                    name={icon}
                    size={23}
                    tint={isOpen ? color.green : looks.paper.soft}
                    isFull={isOpen && icon === 'heart'}
                  />
                </View>
                {/* A longer word would push the others away, so it does not grow with the phone. */}
                <Txt
                  weight={isOpen ? 'bold' : 'semibold'}
                  tone={isOpen ? 'accent' : 'soft'}
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  style={styles.name}
                >
                  {name}
                </Txt>
              </Tap>
            );
          })}
        </View>
      </OnPaper>
    </Animated.View>
  );
}

function TopTabs({ now }: { now: string }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.top, { top }]}>
      <OnSign>
        <View accessibilityRole="tablist" style={styles.topRow}>
          {tabs.map(({ path, name }) => {
            const isOpen = path === now;
            return (
              <Tap
                key={path}
                accessibilityRole="tab"
                accessibilityLabel={t(name)}
                aria-selected={isOpen}
                onPress={() => open(path, now)}
                style={[styles.topTab, isOpen && styles.topOpen]}
              >
                <Txt weight={isOpen ? 'bold' : 'semibold'}>{name}</Txt>
              </Tap>
            );
          })}
        </View>
      </OnSign>
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: color.white,
    boxShadow: '0 -4px 20px rgba(10, 40, 26, 0.10)',
  },
  row: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 7, gap: 2 },
  icon: { height: 30, justifyContent: 'center' },
  name: { fontSize: 13, lineHeight: 18 },
  mark: {
    position: 'absolute',
    top: 7,
    left: 0,
    width: MARK,
    height: 30,
    borderRadius: 15,
    backgroundColor: looks.paper.chosen,
  },
  top: { position: 'absolute', alignSelf: 'center', height: BAR, justifyContent: 'center' },
  topRow: { flexDirection: 'row', gap: 4 },
  topTab: { height: 40, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 20 },
  topOpen: { backgroundColor: looks.sign.chosen },
});
