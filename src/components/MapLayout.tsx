import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Place } from '@/engine/types';
import { color, GUTTER, WIDE } from '@/theme';

import { MAP_RATIO, RouteMap } from './RouteMap';

interface Props {
  stops: readonly Place[];
  /** Stays at the top, over the map on a phone and over the form on a wide window. */
  header: ReactNode;
  /** How much of a phone screen the map takes. */
  mapShare: number;
  children: ReactNode;
}

/** The map above the form on a phone, and next to it in a wide window. */
export function MapLayout({ stops, header, mapShare, children }: Props) {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const isWide = width >= WIDE;
  const map = <RouteMap stops={stops} />;
  // On a short phone the main button would be below the edge of the screen.
  const share = height < 700 ? mapShare * 0.8 : mapShare;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      {isWide && (
        <View style={styles.side}>
          <View style={styles.sideMap}>{map}</View>
        </View>
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // Outside the part that scrolls, so nothing slides under the clock.
        style={[styles.fill, { marginTop: top }]}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottom + GUTTER }]}
      >
        <View style={[styles.column, isWide && styles.columnWide]}>
          {header}
          {!isWide && (
            <View
              style={{
                height: Math.min(height * share, (width - 2 * GUTTER) / MAP_RATIO),
              }}
            >
              {map}
            </View>
          )}
          <View style={isWide ? styles.formWide : styles.form}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, flexDirection: 'row', backgroundColor: color.paper },
  fill: { flex: 1 },
  side: {
    flex: 1.1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: color.line,
  },
  sideMap: { width: '100%', maxWidth: 560, aspectRatio: MAP_RATIO },
  scroll: { flexGrow: 1, paddingTop: 8 },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: GUTTER,
  },
  columnWide: { maxWidth: 520, paddingHorizontal: 40 },
  form: { flex: 1, paddingTop: 12 },
  formWide: { flex: 1, justifyContent: 'center', paddingBottom: 64 },
});
