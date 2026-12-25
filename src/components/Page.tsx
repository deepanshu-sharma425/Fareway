import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, GUTTER } from '@/theme';

import { Arrow } from './Arrow';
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

/** A screen with a back button, a title and one column of content. */
export function Page(props: {
  title?: string;
  subtitle?: string;
  /** Shown at the top right, across from the back button. */
  action?: ReactNode;
  children?: ReactNode;
}) {
  const { title, subtitle, action, children } = props;
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      <StatusBar style="dark" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // Outside the part that scrolls, so nothing slides under the clock.
        style={[styles.fill, { marginTop: top }]}
        contentContainerStyle={{ paddingBottom: bottom + 48 }}
      >
        <View style={styles.column}>
          <View style={styles.bar}>
            <BackButton />
            {action}
          </View>
          {Boolean(title) && (
            <View style={styles.titles}>
              <Txt accessibilityRole="header" size="display" weight="medium">
                {title}
              </Txt>
              {Boolean(subtitle) && <Txt tone="soft">{subtitle}</Txt>}
            </View>
          )}
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.paper },
  fill: { flex: 1 },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingTop: 8,
    paddingHorizontal: GUTTER,
  },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { width: 48, height: 48, marginLeft: -13, alignItems: 'center', justifyContent: 'center' },
  titles: { marginTop: 8, marginBottom: 20, gap: 4 },
});
