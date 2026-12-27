import { NavigationBar } from 'expo-navigation-bar';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type { Photo } from '@/data/photos';
import { color, COLUMN, ease, GUTTER, WIDE, WIDE_COLUMN } from '@/theme';

import { Arrow } from './Arrow';
import { OnSign } from './Look';
import { Picture } from './Picture';
import { Road } from './Road';
import { Tap } from './Tap';
import { Txt } from './Txt';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function BackButton() {
  return (
    <Tap accessibilityLabel="Back" onPress={goBack} style={styles.back}>
      <Arrow to="left" />
    </Tap>
  );
}

interface PageProps {
  title?: string;
  subtitle?: string;
  /** The place, above the sign. */
  photo?: Photo;
  /** At the top right, across from the back button. */
  action?: ReactNode;
  /** More for the sign, such as a search that is a sentence. */
  head?: ReactNode;
  children?: ReactNode;
}

/** Results: a green road sign with the title, and white paper below it. */
export function Page({ title, subtitle, photo, action, head, children }: PageProps) {
  const isWide = useWindowDimensions().width >= WIDE;
  const titles = (
    <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.titles}>
      {Boolean(title) && (
        <Txt accessibilityRole="header" size="display" weight="bold">
          {title}
        </Txt>
      )}
      {Boolean(subtitle) && <Txt tone="soft">{subtitle}</Txt>}
      {head}
    </Animated.View>
  );

  return (
    <Shell
      ground={color.white}
      top={(scrolled) => (
        <>
          {photo && <Landscape photo={photo} action={action} scrolled={scrolled} />}
          {/* On a computer the sign stands in the landscape, like a real one. */}
          <View style={photo && isWide ? [styles.results, styles.board] : styles.sign}>
            <View style={styles.sign}>
              <OnSign>
                <View style={photo && isWide ? styles.onBoard : styles.results}>
                  {!photo && (
                    <View style={styles.bar}>
                      <BackButton />
                      {action}
                    </View>
                  )}
                  {photo ? <View style={styles.underPhoto}>{titles}</View> : titles}
                </View>
              </OnSign>
              <Road size="line" />
            </View>
          </View>
        </>
      )}
    >
      <View style={[styles.results, styles.paper]}>{children}</View>
    </Shell>
  );
}

/** The photo moves slower than the page, so it looks far away. */
function Landscape(props: { photo: Photo; action?: ReactNode; scrolled: SharedValue<number> }) {
  const { photo, action, scrolled } = props;
  const { width, height } = useWindowDimensions();
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, scrolled.get()) * 0.35 }],
  }));
  return (
    <View
      style={[styles.landscape, { height: Math.min(height * (width >= WIDE ? 0.56 : 0.36), 480) }]}
    >
      <Animated.View style={[styles.fill, drift]}>
        <Picture photo={photo} size="large" style={styles.fill} />
      </Animated.View>
      <OnSign>
        <View style={styles.corners}>
          <View style={styles.corner}>
            <BackButton />
          </View>
          {action && <View style={styles.corner}>{action}</View>}
        </View>
      </OnSign>
    </View>
  );
}

/** On a computer the second column stands next to the first one, on a phone below it. */
export function Columns({ children, side }: { children: ReactNode; side: ReactNode }) {
  return (
    <View style={styles.columns}>
      <View style={styles.fill}>{children}</View>
      <View style={styles.side}>{side}</View>
    </View>
  );
}

/** Everything that asks something: the whole page is one green road sign. */
export function SignPage({ bar, children }: { bar?: ReactNode; children: ReactNode }) {
  return (
    <Shell ground={color.green}>
      <OnSign>
        <View style={[styles.column, styles.fill]}>
          {bar && <View style={styles.bar}>{bar}</View>}
          {children}
        </View>
      </OnSign>
    </Shell>
  );
}

/** The one question on a green page. */
export function Question({ title, note }: { title: string; note?: string }) {
  const isWide = useWindowDimensions().width >= WIDE;
  return (
    <Animated.View entering={FadeInDown.duration(480).easing(ease)} style={styles.question}>
      <Txt accessibilityRole="header" size="hero" weight="bold" style={isWide && styles.wideHero}>
        {title}
      </Txt>
      {Boolean(note) && <Txt tone="soft">{note}</Txt>}
    </Animated.View>
  );
}

interface ShellProps {
  ground: string;
  /** What stands above the content and can follow the scrolling. */
  top?: (scrolled: SharedValue<number>) => ReactNode;
  children: ReactNode;
}

function Shell({ ground, top: head, children }: ShellProps) {
  const { top, bottom } = useSafeAreaInsets();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrolled = useScrollOffset(scrollRef);
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: ground }]}>
      <StatusBar style="light" />
      <NavigationBar style={ground === color.green ? 'light' : 'dark'} />
      {/* Stays in place, so nothing slides under the clock. */}
      <View style={{ height: top, backgroundColor: color.green }} />
      <Animated.ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        style={styles.fill}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottom + 40 }]}
      >
        {head?.(scrolled)}
        {children}
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1 },
  sign: { backgroundColor: color.green },
  column: {
    width: '100%',
    maxWidth: COLUMN,
    alignSelf: 'center',
    paddingHorizontal: GUTTER,
  },
  results: {
    width: '100%',
    maxWidth: WIDE_COLUMN,
    alignSelf: 'center',
    paddingHorizontal: GUTTER,
  },
  paper: { paddingTop: 24 },
  landscape: { backgroundColor: color.green, overflow: 'hidden' },
  corners: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  corner: {
    minHeight: 56,
    paddingLeft: GUTTER,
    paddingRight: 12,
    justifyContent: 'center',
    backgroundColor: color.green,
  },
  board: { marginTop: -72 },
  onBoard: { paddingHorizontal: 32, paddingTop: 8 },
  underPhoto: { paddingTop: 16 },
  columns: { flexDirection: 'row', gap: 64 },
  side: { width: 380 },
  bar: {
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 24,
  },
  back: { width: 48, height: 48, marginLeft: -13, alignItems: 'center', justifyContent: 'center' },
  titles: { paddingTop: 4, paddingBottom: 24, gap: 6 },
  question: { marginTop: 20, marginBottom: 20, gap: 8 },
  wideHero: { fontSize: 72, lineHeight: 78, letterSpacing: -2.4 },
});
