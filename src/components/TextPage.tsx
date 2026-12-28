import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Page } from './Page';
import { Txt } from './Txt';

interface TextPageProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** A page to read, made of parts. */
export function TextPage({ title, subtitle, children }: TextPageProps) {
  return (
    <Page title={title} subtitle={subtitle}>
      <View style={styles.text}>{children}</View>
    </Page>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.part}>
      <Txt accessibilityRole="header" size="title" weight="bold">
        {title}
      </Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Lines longer than this are hard to read.
  text: { maxWidth: 640, gap: 36 },
  part: { gap: 12 },
});
