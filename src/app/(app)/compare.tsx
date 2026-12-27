import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BackButton, Question, SignPage } from '@/components/Page';
import { PhotoTiles } from '@/components/PhotoTiles';
import { Txt } from '@/components/Txt';
import { PLACE_PHOTOS } from '@/data/photos';
import { useStart } from '@/lib/start';
import { DESTINATIONS, MONTH_NAMES, thisMonth } from '@/lib/trip';

/** For a person who knows where to go: every place as a photo. A tap opens the ways to get there. */
export default function Compare() {
  const from = useStart();
  if (!from) return <Redirect href="/" />;

  const month = thisMonth();
  const places = DESTINATIONS.filter(({ id }) => id !== from);
  const groups = [
    {
      title: `At its best in ${MONTH_NAMES[month - 1]}`,
      places: places.filter(({ bestMonths }) => bestMonths.includes(month)),
    },
    {
      title: 'Better in other months',
      places: places.filter(({ bestMonths }) => !bestMonths.includes(month)),
    },
  ];

  return (
    <SignPage bar={<BackButton />}>
      <Question title="Where are you going?" />
      {groups.map(
        (group) =>
          group.places.length > 0 && (
            <View key={group.title} style={styles.group}>
              <Txt accessibilityRole="header" size="title" weight="bold">
                {group.title}
              </Txt>
              <PhotoTiles
                areLinks
                label={group.title}
                options={group.places.map(({ id, name }) => ({
                  value: id,
                  name,
                  photo: PLACE_PHOTOS[id],
                }))}
                onSelect={(to) =>
                  router.push({ pathname: '/routes', params: { from, to, month, travellers: 1 } })
                }
              />
            </View>
          ),
      )}
    </SignPage>
  );
}

const styles = StyleSheet.create({
  group: { gap: 16, marginTop: 8, marginBottom: 32 },
});
