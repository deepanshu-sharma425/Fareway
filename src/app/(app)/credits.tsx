import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlatList, Linking, StyleSheet, useWindowDimensions, View } from 'react-native';

import { OnSign } from '@/components/Look';
import { WayBack } from '@/components/Page';
import { PhotoViewer } from '@/components/PhotoViewer';
import { Picture } from '@/components/Picture';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import { color, looks, radius, WIDE_COLUMN } from '@/theme';

const DATA = [
  {
    name: 'Cities and villages',
    by: 'GeoNames, CC BY 4.0',
    url: 'https://www.geonames.org/',
  },
  { name: 'Airports', by: 'OurAirports, public domain', url: 'https://ourairports.com/data/' },
  { name: 'Railway stations', by: 'DataMeet', url: 'https://github.com/datameet/railways' },
  {
    name: 'Usual weather',
    by: 'The climate tables of Wikipedia, CC BY-SA 4.0',
    url: 'https://en.wikipedia.org/wiki/Climate_of_India',
  },
  {
    name: 'Road distances',
    by: 'OpenStreetMap contributors, ODbL',
    url: 'https://www.openstreetmap.org/copyright',
  },
  { name: 'Icons', by: 'Lucide, ISC License', url: 'https://lucide.dev/license' },
];

/** The same photo can show the place and a sight. */
const photos = [
  ...new Map(
    [
      ...Object.values(PLACE_PHOTOS),
      ...Object.values(SIGHTS).flatMap((all) => all.map((sight) => sight.photo)),
    ].map((photo) => [photo.page, photo]),
  ).values(),
];

export default function Credits() {
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [initial, open] = useState<number | null>(null);
  const columns = width >= 920 ? 4 : width >= 600 ? 3 : 2;
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <OnSign>
        <View style={[styles.bar, { paddingTop: top + 8 }]}>
          <WayBack />
          <Txt weight="bold" style={{ flexShrink: 1 }}>
            Photos and data
          </Txt>
        </View>
      </OnSign>
      <FlatList
        key={columns}
        data={photos}
        numColumns={columns}
        keyExtractor={(photo) => photo.page}
        contentContainerStyle={[styles.list, { paddingBottom: bottom + 24 }]}
        ListHeaderComponent={
          <View style={styles.intro}>
            <Txt size="title" weight="bold">
              {photos.length}{' '}
              <Txt size="title" weight="bold">
                Photos
              </Txt>
            </Txt>
            <Txt size="small" tone="soft">
              The photos are from Wikimedia Commons. We made them smaller and cut off their edges.
            </Txt>
          </View>
        }
        renderItem={({ item, index }) => (
          <Tap
            style={[styles.tile, { width: `${100 / columns}%` }]}
            accessibilityLabel={item.alt}
            onPress={() => open(index)}
          >
            <Picture photo={item} style={styles.photo} />
            <Txt size="small" weight="semibold" numberOfLines={2}>
              {item.alt}
            </Txt>
            <Txt size="small" tone="soft" numberOfLines={1}>
              {item.by} · {item.license}
            </Txt>
          </Tap>
        )}
        ListFooterComponent={
          <View style={styles.intro}>
            <Txt size="title" weight="bold">
              Thank you to everyone who shares their work.
            </Txt>
            {DATA.map(({ name, by, url }) => (
              <Credit key={name} name={name} by={by} url={url} />
            ))}
          </View>
        }
      />
      {initial !== null && (
        <PhotoViewer photos={photos} initial={initial} onClose={() => open(null)} />
      )}
    </View>
  );
}

function Credit({ name, by, url }: { name: string; by: string; url: string }) {
  return (
    <Tap accessibilityRole="link" onPress={() => Linking.openURL(url)} style={styles.credit}>
      <Txt weight="semibold">{name}</Txt>
      <View style={styles.by}>
        <Txt size="small" tone="accent">
          {by}
        </Txt>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.white },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingHorizontal: 22,
    paddingBottom: 12,
    backgroundColor: color.green,
  },
  list: { width: '100%', alignSelf: 'center', maxWidth: WIDE_COLUMN, paddingHorizontal: 12 },
  intro: { marginHorizontal: 6, marginVertical: 20, gap: 8 },
  tile: { padding: 6, gap: 4, marginBottom: 10 },
  photo: { width: '100%', aspectRatio: 1.2, borderRadius: radius.tile },
  credit: {
    minHeight: 48,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  by: { flexShrink: 1 },
});
