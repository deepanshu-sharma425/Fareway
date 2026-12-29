import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { looks, radius } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { Txt } from './Txt';

export interface Fact {
  icon: IconName;
  value: string;
  /** What the value is about, in a few words. */
  about: string;
}

/** The things that people look for first, next to each other. */
export function Facts({ facts }: { facts: readonly Fact[] }) {
  // "11°/-1°" stays on one line, also on the smallest phones.
  const isSmall = useWindowDimensions().width < 360;
  return (
    <View style={[styles.facts, isSmall && styles.smallFacts]}>
      {facts.map(({ icon, value, about }) => (
        <View
          key={about}
          accessible
          accessibilityLabel={`${value}, ${about}`}
          style={[styles.fact, isSmall && styles.smallFact]}
        >
          <Icon name={icon} tint={looks.paper.accent} />
          <Txt weight="bold" style={[styles.value, isSmall && styles.smallValue]}>
            {value}
          </Txt>
          <Txt size="small" tone="soft" style={styles.about}>
            {about}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', gap: 10 },
  fact: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  smallFacts: { gap: 8 },
  smallFact: { paddingHorizontal: 9 },
  value: { marginTop: 8, lineHeight: 22, fontVariant: ['tabular-nums'] },
  smallValue: { fontSize: 15 },
  about: { fontSize: 14, lineHeight: 18 },
});
