import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, GUTTER, WIDE } from '@/theme';

interface Props {
  /** The top line of the green part. */
  header: ReactNode;
  /** Fills the rest of the green part. */
  board: ReactNode;
  /** Height of the board on a phone. In a wide window it takes all the space. */
  boardHeight: number;
  children: ReactNode;
}

/** A green board like a road sign, above the form on a phone and next to it in a wide window. */
export function SplitLayout({ header, board, boardHeight, children }: Props) {
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const isWide = width >= WIDE;

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.page, isWide && styles.pageWide]}>
      <StatusBar style="light" />
      {/* Stays in place, so nothing slides under the clock. */}
      <View style={{ height: top, backgroundColor: color.green }} />
      {isWide && (
        <View style={styles.side}>
          <View style={styles.sideHeader}>{header}</View>
          <View style={styles.fill}>{board}</View>
        </View>
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={styles.fill}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottom + GUTTER }]}
      >
        {!isWide && (
          <View style={styles.top}>
            <View style={styles.header}>{header}</View>
            <View style={{ height: boardHeight }}>{board}</View>
          </View>
        )}
        <View style={[styles.form, isWide && styles.formWide]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.paper },
  pageWide: { flexDirection: 'row' },
  fill: { flex: 1 },
  side: { flex: 1, backgroundColor: color.green },
  sideHeader: { paddingHorizontal: 40, paddingTop: 24 },
  scroll: { flexGrow: 1 },
  top: { backgroundColor: color.green },
  header: { paddingHorizontal: GUTTER, paddingTop: 4 },
  form: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingTop: 28,
    paddingHorizontal: GUTTER,
  },
  formWide: { flex: 1, maxWidth: 520, justifyContent: 'center', paddingBottom: 28 },
});
