import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { t } from '@/i18n';
import { color, ease, GUTTER, WIDE } from '@/theme';

import { OnPaper } from './Look';
import { Txt } from './Txt';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Slides up from the bottom on a phone, and opens in the middle of a wide window. */
export function Sheet({ open, title, onClose, children }: Props) {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const isWide = width >= WIDE;

  // Stays mounted until the closing animation is over.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const shown = useSharedValue(0);
  useEffect(() => {
    if (!mounted) return;
    shown.set(
      withTiming(open ? 1 : 0, { duration: open ? 420 : 220, easing: ease }, (finished) => {
        if (finished && !open) scheduleOnRN(setMounted, false);
      }),
    );
  }, [open, mounted, shown]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: shown.get() * 0.35 }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: isWide ? shown.get() : 1,
    transform: [{ translateY: (1 - shown.get()) * (isWide ? 16 : height * 0.7) }],
  }));

  return (
    <Modal visible={mounted} transparent statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.fill, isWide ? styles.middle : styles.bottom]}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable accessibilityLabel={t('Close')} style={styles.fill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.panel,
            isWide && styles.panelWide,
            { maxHeight: height * 0.8, paddingBottom: Math.max(bottom, GUTTER) },
            panelStyle,
          ]}
        >
          <OnPaper>
            <Txt accessibilityRole="header" size="title" weight="bold" style={styles.title}>
              {title}
            </Txt>
            <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
          </OnPaper>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
  middle: { justifyContent: 'center', alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: color.ink },
  panel: {
    width: '100%',
    paddingTop: GUTTER,
    backgroundColor: color.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  panelWide: { maxWidth: 440, borderRadius: 16 },
  title: { paddingHorizontal: GUTTER, paddingBottom: 8 },
  content: { paddingHorizontal: GUTTER },
});
