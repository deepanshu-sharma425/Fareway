import { StyleSheet, View } from 'react-native';

const DARK = '6, 32, 21';

/** Darkens one end of a photo, so white words on it are easy to read on a bright sky too. */
export function Shade({
  at,
  size = '60%',
}: {
  at: 'top' | 'bottom';
  size?: number | `${number}%`;
}) {
  return (
    <View
      aria-hidden
      style={[styles.shade, at === 'top' ? styles.top : styles.bottom, { height: size }]}
    />
  );
}

const styles = StyleSheet.create({
  shade: { position: 'absolute', left: 0, right: 0, pointerEvents: 'none' },
  top: {
    top: 0,
    backgroundImage: `linear-gradient(to bottom, rgba(${DARK}, 0.55), rgba(${DARK}, 0))`,
  },
  bottom: {
    bottom: 0,
    backgroundImage: `linear-gradient(to top, rgba(${DARK}, 0.82), rgba(${DARK}, 0.42) 45%, rgba(${DARK}, 0))`,
  },
});
