import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/Field';
import { BackButton, Question, SignPage } from '@/components/Page';
import { PhotoTiles } from '@/components/PhotoTiles';
import { Txt } from '@/components/Txt';
import { PLACE_PHOTOS } from '@/data/photos';
import { t } from '@/i18n';
import { findDestinations } from '@/lib/cities';
import { useStart } from '@/lib/start';
import { DESTINATIONS, MONTH_NAMES, thisMonth } from '@/lib/trip';

/** For a person who knows where to go: every place as a photo. A tap opens the ways to get there. */
export default function Compare() {
  const from = useStart();
  const [text, setText] = useState('');
  if (!from) return <Redirect href="/" />;

  const month = thisMonth();
  const all = DESTINATIONS.filter(({ id }) => id !== from);
  const places = text.trim() === '' ? all : findDestinations(text, all);
  const groups = [
    {
      title: t('At its best in {month}', { month: t(MONTH_NAMES[month - 1]) }),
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
      <View style={styles.search}>
        <Field
          label={t('{count} places. Type a name or a state', { count: all.length })}
          value={text}
          onChangeText={setText}
          autoCorrect={false}
          maxLength={40}
        />
      </View>
      {groups.map(
        (group) =>
          group.places.length > 0 && (
            <View key={group.title} style={styles.group}>
              <Txt accessibilityRole="header" size="title" weight="bold">
                {group.title}
              </Txt>
              <PhotoTiles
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
      {places.length === 0 && (
        <Txt aria-live="polite">Fareway does not know this place yet. Try one close to it.</Txt>
      )}
    </SignPage>
  );
}

const styles = StyleSheet.create({
  search: { marginBottom: 32 },
  group: { gap: 16, marginBottom: 32 },
});
