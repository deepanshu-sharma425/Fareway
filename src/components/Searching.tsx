import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import type { Photo } from '@/data/photos';
import { color, ease, radius } from '@/theme';

import { OnSign } from './Look';
import { Picture } from './Picture';
import { Road } from './Road';
import { Shade } from './Shade';
import { Txt } from './Txt';

const EACH_MS = 1300;

/** While the AI chooses, the places that it chooses from go by, as if seen from a car. */
export function Searching({ text, photos }: { text: string; photos: readonly Photo[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = setInterval(() => setAt((now) => (now + 1) % photos.length), EACH_MS);
    return () => clearInterval(timer);
  }, [photos.length]);
  const before = photos[(at + photos.length - 1) % photos.length];

  return (
    <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.card}>
      <View aria-hidden style={styles.photos}>
        {/* The last one stays below, so nothing flashes while the next one comes in. */}
        <Picture photo={before} style={StyleSheet.absoluteFill} />
        <Animated.View
          key={at}
          entering={FadeIn.duration(620).easing(ease)}
          style={StyleSheet.absoluteFill}
        >
          <Picture photo={photos[at]} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Shade at="bottom" size="80%" />
      </View>
      <OnSign>
        <View accessibilityLiveRegion="polite" style={styles.text}>
          <Txt size="title" weight="bold">
            {text}
          </Txt>
        </View>
        <Road />
      </OnSign>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    maxWidth: 640,
    overflow: 'hidden',
    borderRadius: radius.photo,
    backgroundColor: color.green,
  },
  photos: { height: 300 },
  text: { position: 'absolute', left: 20, right: 20, bottom: 64 + 16 },
});
