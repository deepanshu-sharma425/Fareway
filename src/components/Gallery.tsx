import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeOut,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Photo } from '@/data/photos';
import { color, ease, radius } from '@/theme';

import { startOf } from './photoMove';
import type { Box } from './photoMove';
import { PhotoViewer, SeeImages } from './PhotoViewer';
import { Tap } from './Tap';
import { Picture } from './Picture';
import { Shade } from './Shade';

/** The photo moves slower than the page, so it looks far away, and it grows when pulled down. */
export function Depth(props: {
  height: number;
  scrolled: SharedValue<number>;
  children: ReactNode;
}) {
  const { height, scrolled, children } = props;
  const style = useAnimatedStyle(() => {
    const y = scrolled.get();
    return {
      transform: [{ translateY: y < 0 ? y / 2 : y * 0.4 }, { scale: 1 + Math.max(0, -y) / height }],
    };
  });
  return (
    <View style={[styles.window, { height }]}>
      <Animated.View style={[{ height }, style]}>{children}</Animated.View>
    </View>
  );
}

interface GalleryProps {
  photos: readonly Photo[];
  height: number;
  scrolled: SharedValue<number>;
  /** How much of the photo lies under the paper. */
  covered: number;
  /** How far down the photo is dark, for the clock and the buttons. */
  shade: number;
}

/** The photos of a place across the whole phone. They turn like pages. */
export function Gallery({ photos, height, scrolled, covered, shade }: GalleryProps) {
  const { width } = useWindowDimensions();
  const [initial, open] = useState<number | null>(null);
  const at = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    at.set(event.contentOffset.x / width);
  });
  return (
    <View>
      <Depth height={height} scrolled={scrolled}>
        <Animated.ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
        >
          {photos.map((photo, index) => (
            <Tap key={photo.page} onPress={() => open(index)} accessibilityLabel={photo.alt}>
              <Picture
                photo={photo}
                size={index === 0 ? 'large' : 'small'}
                style={{ width, height }}
              />
            </Tap>
          ))}
        </Animated.ScrollView>
        <Shade at="top" size={shade} />
        <Shade at="bottom" size={covered + 70} />
      </Depth>
      <SeeImages
        count={photos.length}
        bottom={covered + 26}
        onPress={() => open(Math.min(photos.length - 1, Math.max(0, Math.round(at.get()))))}
      />
      {initial !== null && (
        <PhotoViewer photos={photos} initial={initial} onClose={() => open(null)} />
      )}
      {photos.length > 1 && (
        <View aria-hidden style={[styles.dots, { bottom: covered + 14 }]}>
          {photos.map((photo, index) => (
            <Dot key={photo.page} index={index} at={at} />
          ))}
        </View>
      )}
    </View>
  );
}

function Dot({ index, at }: { index: number; at: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const near = interpolate(Math.abs(at.get() - index), [0, 1], [1, 0], Extrapolation.CLAMP);
    return { width: 7 + near * 13, opacity: 0.6 + near * 0.4 };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const GAP = 10;

/** On a computer there is room for three photos at once. */
export function PhotoWall({ photos, height }: { photos: readonly Photo[]; height: number }) {
  const [initial, open] = useState<number | null>(null);
  const [first, ...others] = photos;
  const small = others.slice(0, 2);
  return (
    <View style={[styles.wall, { height }]}>
      <Tap style={styles.first} accessibilityLabel={first.alt} onPress={() => open(0)}>
        <Picture photo={first} size="large" style={styles.first} />
      </Tap>
      {small.length > 0 && (
        <View style={styles.others}>
          {small.map((photo, i) => (
            <Tap
              key={photo.page}
              style={styles.other}
              accessibilityLabel={photo.alt}
              onPress={() => open(i + 1)}
            >
              <Picture photo={photo} style={styles.other} />
            </Tap>
          ))}
        </View>
      )}
      <SeeImages count={photos.length} bottom={16} onPress={() => open(0)} />
      {initial !== null && (
        <PhotoViewer photos={photos} initial={initial} onClose={() => open(null)} />
      )}
    </View>
  );
}

/** How wide the first photo of the wall is. */
export const firstOfWall = (width: number, count: number) =>
  count > 1 ? ((width - GAP) * 2) / 3 : width;

const MOVE_MS = 520;

/**
 * After a tap on a card, the photo of the card grows to its place on the new page. It lies over the
 * page until it is there.
 */
export function GrowingPhoto({ photo, end, round }: { photo: Photo; end: Box; round: number }) {
  const [start, setStart] = useState(() => startOf(photo));
  const moved = useSharedValue(0);

  useEffect(() => {
    moved.set(
      withTiming(1, { duration: MOVE_MS, easing: ease }, (finished) => {
        if (finished) scheduleOnRN(setStart, null);
      }),
    );
  }, [moved]);

  const place = useAnimatedStyle(() => {
    if (!start) return {};
    const between = (from: number, to: number) => from + (to - from) * moved.get();
    return {
      left: between(start.x, end.x),
      top: between(start.y, end.y),
      width: between(start.width, end.width),
      height: between(start.height, end.height),
      borderRadius: between(radius.photo, round),
    };
  });

  if (!start) return null;
  return (
    <Animated.View exiting={FadeOut.duration(180)} style={[styles.growing, place]}>
      <Picture isGrowing photo={photo} size="large" style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden', backgroundColor: color.green },
  dots: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    pointerEvents: 'none',
  },
  dot: { height: 7, borderRadius: 3.5, backgroundColor: color.white },
  wall: { flexDirection: 'row', gap: GAP },
  first: { flex: 2, borderRadius: radius.photo },
  others: { flex: 1, gap: GAP },
  other: { flex: 1, borderRadius: radius.photo },
  growing: { position: 'absolute', overflow: 'hidden', pointerEvents: 'none' },
});
