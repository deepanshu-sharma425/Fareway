import { Linking, StyleSheet, View } from 'react-native';

import { Page } from '@/components/Page';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { PLACE_PHOTOS, SIGHTS } from '@/data/photos';
import { looks } from '@/theme';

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
  return (
    <Page title="Photos and data" subtitle="Thank you to everyone who shares their work.">
      {DATA.map(({ name, by, url }) => (
        <Credit key={name} name={name} by={by} url={url} />
      ))}
      <Txt style={styles.note}>
        The photos are from Wikimedia Commons. We made them smaller and cut off their edges.
      </Txt>
      {photos.map(({ alt, by, license, page }) => (
        <Credit key={page} name={alt} by={`${by}, ${license}`} url={page} />
      ))}
    </Page>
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
  note: { marginTop: 32, marginBottom: 8 },
  credit: {
    minHeight: 48,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  by: { flexShrink: 1 },
});
