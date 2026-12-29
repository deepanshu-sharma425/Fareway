import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Sight } from '@/data/photos';
import { GUTTER, radius, WIDE } from '@/theme';

import { Picture } from './Picture';
import { Txt } from './Txt';

const TILE = 232;
const GAP = 16;

/** What there is to see. On a phone the photos scroll sideways. */
export function Sights({ sights }: { sights: readonly Sight[] }) {
  const isWide = useWindowDimensions().width >= WIDE;
  const tiles = sights.map(({ name, about, photo }) => (
    <View key={name} style={isWide ? styles.wide : styles.tile}>
      <Picture photo={photo} style={styles.photo} />
      <Txt weight="bold" style={styles.name}>
        {name}
      </Txt>
      <Txt size="small" tone="soft">
        {about}
      </Txt>
    </View>
  ));
  if (isWide) return <View style={styles.row}>{tiles}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={TILE + GAP}
      decelerationRate="fast"
      style={styles.edge}
      contentContainerStyle={styles.scroll}
    >
      {tiles}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP },
  wide: { flex: 1 },
  tile: { width: TILE },
  edge: { marginHorizontal: -GUTTER, flexGrow: 0 },
  scroll: { paddingHorizontal: GUTTER, gap: GAP },
  photo: { aspectRatio: 4 / 3, borderRadius: radius.tile },
  name: { marginTop: 10 },
});
