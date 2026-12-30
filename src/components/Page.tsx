import { NavigationBar } from 'expo-navigation-bar';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { createContext, use, useEffect, useRef } from 'react';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type { Photo } from '@/data/photos';
import { useHome } from '@/session/SessionProvider';
import { BAR, color, COLUMN, ease, GUTTER, radius, TABS, WIDE, WIDE_COLUMN } from '@/theme';

import { Account } from './Account';
import { Arrow } from './Arrow';
import { Depth, firstOfWall, Gallery, GrowingPhoto, PhotoWall } from './Gallery';
import { goHome } from './goHome';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { OnPaper, OnSign } from './Look';
import { Picture } from './Picture';
import { RoundButton } from './RoundButton';
import { Shade } from './Shade';
import { tight, Txt } from './Txt';

/** The paper lies over the end of the photo or the sign, with round corners. */
const OVERLAP = radius.panel;

/** One page back, or straight to the first page. The questions alone are nine pages. */
export function WayBack() {
  const home = useHome();
  return (
    <View style={styles.wayBack}>
      <RoundButton
        label="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(home))}
      >
        <Arrow to="left" />
      </RoundButton>
      {/* Without an account the first page is the sign-in page, and the arrow leads there. */}
      {home === '/' && (
        <RoundButton isLink label="Home page" onPress={goHome}>
          <Icon name="home" size={21} />
        </RoundButton>
      )}
    </View>
  );
}

interface PageProps {
  title: string;
  subtitle?: string;
  /** The place. The first photo is the large one. */
  photos?: readonly Photo[];
  /** At the top right, across from the back button. */
  action?: ReactNode;
  /** Below the title, such as the answers that can change. */
  head?: ReactNode;
  /** Stays at the bottom of a phone. */
  foot?: ReactNode;
  /** One of the main pages. It has the logo and the tabs in place of the way back. */
  isTab?: boolean;
  children?: ReactNode;
}

/** Results: photos or a green road sign at the top, and white paper that lies over its end. */
export function Page(props: PageProps) {
  const { title, subtitle, photos, action, head, foot, isTab = false, children } = props;
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const isWide = width >= WIDE;

  const titles = (
    <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.titles}>
      <View style={styles.names}>
        <Txt accessibilityRole="header" size="display" weight="bold">
          {title}
        </Txt>
        {Boolean(subtitle) && <Txt tone="soft">{subtitle}</Txt>}
      </View>
      {head}
    </Animated.View>
  );
  const bar = (scrolled: SharedValue<number>, clearUntil: number) => (
    <TopBar scrolled={scrolled} clearUntil={clearUntil} title={title} maxWidth={WIDE_COLUMN}>
      {isTab ? <Logo /> : <WayBack />}
      {action ?? (isTab && <Account />)}
    </TopBar>
  );
  const shared = { ground: color.white, foot, isTab };

  if (!photos) {
    return (
      <Shell
        {...shared}
        bar={(scrolled) => bar(scrolled, 0)}
        top={() => (
          <View style={[styles.sign, styles.header, { paddingTop: top + BAR + 4 }]}>
            {/* So nothing white shows when an iPhone pulls the page down. */}
            <View style={styles.above} />
            <OnSign>
              <View style={styles.results}>{titles}</View>
            </OnSign>
          </View>
        )}
      >
        <View style={styles.panel}>
          <View style={styles.results}>{children}</View>
        </View>
      </Shell>
    );
  }

  if (isWide) {
    const inside = Math.min(width, WIDE_COLUMN) - 2 * GUTTER;
    const wall = { top: top + BAR + 24, height: Math.min(height * 0.5, 440) };
    return (
      <Shell
        {...shared}
        bar={(scrolled) => bar(scrolled, 0)}
        over={
          <GrowingPhoto
            photo={photos[0]}
            round={radius.photo}
            end={{
              x: (width - inside) / 2,
              y: wall.top,
              width: firstOfWall(inside, photos.length),
              height: wall.height,
            }}
          />
        }
      >
        <View style={[styles.results, { paddingTop: wall.top }]}>
          <PhotoWall photos={photos} height={wall.height} />
          <View style={styles.underWall}>{titles}</View>
          {children}
        </View>
      </Shell>
    );
  }

  const full = Math.round(Math.min(height * 0.42, 420));
  return (
    <Shell
      {...shared}
      bar={(scrolled) => bar(scrolled, full - OVERLAP - top - BAR)}
      top={(scrolled) => (
        <Gallery
          photos={photos}
          height={full}
          scrolled={scrolled}
          covered={OVERLAP}
          shade={top + BAR + 16}
        />
      )}
      over={<GrowingPhoto photo={photos[0]} round={0} end={{ x: 0, y: 0, width, height: full }} />}
    >
      <View style={styles.panel}>
        <View style={styles.results}>
          {titles}
          {children}
        </View>
      </View>
    </Shell>
  );
}

interface TopBarProps {
  scrolled: SharedValue<number>;
  /** So far the photo shows behind the bar. With 0 the bar is always green. */
  clearUntil?: number;
  /** Comes up when the title of the page is out of sight. */
  title?: string;
  maxWidth: number;
  children?: ReactNode;
}

const LONG_TITLE = 14;

/** Stays at the top, so the way back is always one tap away. */
function TopBar({ scrolled, clearUntil = 0, title, maxWidth, children }: TopBarProps) {
  const { top } = useSafeAreaInsets();
  const titleFrom = clearUntil > 0 ? clearUntil + 44 : 40;
  const groundStyle = useAnimatedStyle(() => ({
    opacity:
      clearUntil === 0
        ? 1
        : interpolate(scrolled.get(), [clearUntil - 24, clearUntil], [0, 1], Extrapolation.CLAMP),
  }));
  const titleStyle = useAnimatedStyle(() => {
    const shown = interpolate(
      scrolled.get(),
      [titleFrom, titleFrom + 24],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 10 }] };
  });

  return (
    <View style={[styles.top, { height: top + BAR, paddingTop: top }]}>
      <Animated.View style={[styles.topGround, groundStyle]} />
      <OnSign>
        <View style={[styles.bar, { maxWidth }]}>
          {Boolean(title) && (
            <Animated.View
              aria-hidden
              style={[styles.barTitle, title!.length > LONG_TITLE && styles.longTitle, titleStyle]}
            >
              <Txt weight="bold" numberOfLines={1}>
                {title}
              </Txt>
            </Animated.View>
          )}
          {children}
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

export interface CoverPhoto {
  photo: Photo;
  /** Where it is. */
  name: string;
}

interface SignPageProps {
  bar?: ReactNode;
  /** A place to look forward to, above the question. */
  cover?: CoverPhoto;
  /** Stays at the bottom of the screen, for a button below a long list. */
  foot?: ReactNode;
  isTab?: boolean;
  children: ReactNode;
}

/** Pages with a cover open on white paper. The remaining questions use green. */
export function SignPage({ bar, cover, foot, isTab, children }: SignPageProps) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const isWide = width >= WIDE;
  const full = Math.round(Math.min(height * 0.33, 340)) + top / 2;
  const hasPhotoAbove = cover !== undefined && !isWide;
  const Surface = cover ? OnPaper : OnSign;

  return (
    <Shell
      ground={hasPhotoAbove ? color.white : color.green}
      isTab={isTab}
      foot={foot && <View style={styles.column}>{foot}</View>}
      bar={(scrolled) => (
        <TopBar
          scrolled={scrolled}
          clearUntil={hasPhotoAbove ? full - OVERLAP - top - BAR : 0}
          maxWidth={cover && isWide ? WIDE_COLUMN + 160 : COLUMN}
        >
          {bar}
        </TopBar>
      )}
      top={(scrolled) =>
        hasPhotoAbove && (
          <>
            <Depth height={full} scrolled={scrolled}>
              <SlowZoom>
                <Picture photo={cover.photo} size="large" style={StyleSheet.absoluteFill} />
              </SlowZoom>
              <Shade at="top" size={top + BAR + 24} />
              <Shade at="bottom" size={110} />
            </Depth>
            <View style={[styles.caption, { top: full - OVERLAP - 46 }]}>
              <Caption name={cover.name} />
            </View>
          </>
        )
      }
      side={
        cover &&
        isWide && (
          <View style={[styles.sidePhoto, { marginTop: top + BAR + 8 }]}>
            <SlowZoom>
              <Picture photo={cover.photo} size="large" style={StyleSheet.absoluteFill} />
            </SlowZoom>
            <Shade at="bottom" size={120} />
            <View style={styles.sideCaption}>
              <Caption name={cover.name} />
            </View>
          </View>
        )
      }
    >
      <Surface>
        <View
          style={
            hasPhotoAbove
              ? [styles.coverPanel]
              : cover
                ? [styles.coverPanel, styles.widePanel, { marginTop: top + BAR + 8 }]
                : [styles.fill, { paddingTop: top + BAR }]
          }
        >
          <View style={[styles.column, cover ? styles.coverColumn : styles.fill]}>{children}</View>
        </View>
      </Surface>
    </Shell>
  );
}

const Caption = ({ name }: { name: string }) => (
  <OnSign>
    <View style={styles.captionRow}>
      <Icon name="pin" size={15} tint={color.yellow} />
      <Txt size="small" weight="semibold">
        {name}
      </Txt>
    </View>
  </OnSign>
);

/** The photo settles down, once. A photo that never rests distracts from the question. */
function SlowZoom({ children }: { children: ReactNode }) {
  const settled = useSharedValue(0);
  useEffect(() => {
    settled.set(withTiming(1, { duration: 5000, easing: Easing.out(Easing.cubic) }));
  }, [settled]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1.1 - settled.get() * 0.1 }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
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

/** A part of the page that a button can scroll to. */
export type Target = RefObject<ComponentRef<typeof View> | null>;

const ScrollContext = createContext<(target: Target) => void>(() => {});

/** Moves the page to one of its parts. */
export const useScrollTo = () => use(ScrollContext);

/** Its fields move up when the keyboard opens. The photo above them would leave room for only one. */
export function AboveKeyboard({ children }: { children: ReactNode }) {
  const fields = useRef<ComponentRef<typeof View>>(null);
  const scrollTo = useScrollTo();
  useEffect(() => {
    const opened = Keyboard.addListener('keyboardDidShow', () => scrollTo(fields));
    return () => opened.remove();
  });
  return (
    <View ref={fields} collapsable={false}>
      {children}
    </View>
  );
}

interface ShellProps {
  ground: string;
  bar: (scrolled: SharedValue<number>) => ReactNode;
  /** What stands above the content and can follow the scrolling. */
  top?: (scrolled: SharedValue<number>) => ReactNode;
  /** Next to the content, on a computer. */
  side?: ReactNode;
  /** Lies over the page. */
  over?: ReactNode;
  foot?: ReactNode;
  isTab?: boolean;
  children: ReactNode;
}

function Shell(props: ShellProps) {
  const { ground, bar, top: head, side, over, foot, isTab = false, children } = props;
  const { top, bottom } = useSafeAreaInsets();
  const hasTabs = useWindowDimensions().width < WIDE && isTab;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrolled = useScrollOffset(scrollRef);
  const isPaper = ground === color.white;

  const scrollTo = (target: Target) =>
    target.current?.measureInWindow((_x, y) =>
      scrollRef.current?.scrollTo({ y: scrolled.get() + y - top - BAR - 16, animated: true }),
    );

  return (
    <ScrollContext value={scrollTo}>
      <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: ground }]}>
        <StatusBar style="light" />
        <NavigationBar style={isPaper || hasTabs ? 'dark' : 'light'} />
        <View style={styles.beside}>
          <Animated.ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            style={styles.fill}
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: foot ? 32 : bottom + 40 + (hasTabs ? TABS : 0) },
            ]}
          >
            {head?.(scrolled)}
            {children}
          </Animated.ScrollView>
          {side}
        </View>
        {foot && (
          <View
            style={[
              styles.foot,
              isPaper ? styles.paperFoot : styles.sign,
              { paddingBottom: Math.max(bottom, 12) + 4 },
            ]}
          >
            {isPaper ? foot : <OnSign>{foot}</OnSign>}
          </View>
        )}
        {over}
        {bar(scrolled)}
      </KeyboardAvoidingView>
    </ScrollContext>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  beside: { flex: 1, flexDirection: 'row' },
  scroll: { flexGrow: 1 },
  sign: { backgroundColor: color.green },
  // The titles have a space below them already.
  header: { paddingBottom: OVERLAP },
  above: {
    position: 'absolute',
    top: -800,
    left: 0,
    right: 0,
    height: 800,
    backgroundColor: color.green,
  },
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
  panel: {
    flexGrow: 1,
    marginTop: -OVERLAP,
    paddingTop: 24,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    backgroundColor: color.white,
  },
  coverPanel: {
    flexGrow: 1,
    marginTop: -OVERLAP,
    paddingTop: 4,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    backgroundColor: color.white,
  },
  coverColumn: { flexGrow: 1 },
  widePanel: {
    marginHorizontal: GUTTER,
    paddingHorizontal: 8,
    paddingBottom: 32,
    borderRadius: radius.panel,
  },
  underWall: { paddingTop: 24 },
  foot: { paddingTop: 12 },
  paperFoot: { backgroundColor: color.white, boxShadow: '0 -4px 20px rgba(10, 40, 26, 0.10)' },
  columns: { flexDirection: 'row', gap: 64 },
  side: { width: 380 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'box-none' },
  topGround: { ...StyleSheet.absoluteFill, backgroundColor: color.green, pointerEvents: 'none' },
  bar: {
    width: '100%',
    height: BAR,
    alignSelf: 'center',
    paddingHorizontal: GUTTER,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    pointerEvents: 'box-none',
  },
  // In the middle of the bar, between the two buttons and the action.
  barTitle: {
    ...StyleSheet.absoluteFill,
    left: GUTTER + 104,
    right: GUTTER + 104,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  /** Not in the middle, but with room for a few more words. */
  longTitle: { right: GUTTER + 44 },
  wayBack: { flexDirection: 'row', gap: 10, marginLeft: -4 },
  names: { gap: 2 },
  titles: { paddingBottom: 24, gap: 16 },
  question: { marginTop: 20, marginBottom: 20, gap: 8 },
  wideHero: { ...tight(52, 60), letterSpacing: -2 },
  caption: { position: 'absolute', right: GUTTER, pointerEvents: 'none' },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(4,30,25,0.72)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 24,
  },
  sidePhoto: {
    width: '46%',
    marginRight: GUTTER,
    marginBottom: GUTTER,
    borderRadius: radius.panel,
    overflow: 'hidden',
  },
  sideCaption: { position: 'absolute', left: 20, bottom: 18 },
});
