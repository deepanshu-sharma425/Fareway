import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { seasonOf } from '@/components/drawings';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { KindIcon } from '@/components/KindIcon';
import { Page } from '@/components/Page';
import { PhotoRow, PhotoTiles } from '@/components/PhotoTiles';
import { Tabs } from '@/components/Tabs';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { PLACE_PHOTOS } from '@/data/photos';
import type { Interest, Place } from '@/engine/types';
import { t } from '@/i18n';
import { findDestinations } from '@/lib/cities';
import { LIKES } from '@/lib/plan';
import { useStart } from '@/lib/start';
import { DESTINATIONS, MONTH_NAMES, thisMonth } from '@/lib/trip';
import { color, looks } from '@/theme';

/** "Somewhere close" needs a start, and this page works without one. */
const KINDS = LIKES.filter(({ value }) => value !== 'close');
/** So many photos in one row, and so many at once in a list. */
const IN_ROW = 12;
const STEP = 24;

type Kind = Interest | 'all' | 'now';

/** The best places for something, with the very best first. */
const placesFor = (kind: Interest, places: readonly Place[]) =>
  places.filter(({ offers }) => offers[kind]?.[0] === 3);

const optionOf = ({ id, name, state }: Place) => ({
  value: id,
  name,
  detail: state === name ? undefined : state,
  photo: PLACE_PHOTOS[id],
});

/** Every place as a photo, for a person who wants to look around or knows where to go. */
export default function Explore() {
  const from = useStart();
  const [text, setText] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [limit, setLimit] = useState(STEP);

  const month = thisMonth();
  const all = DESTINATIONS.filter(({ id }) => id !== from);
  const isNow = ({ bestMonths }: Place) => bestMonths.includes(month);
  const nowTitle = t('At its best in {month}', { month: t(MONTH_NAMES[month - 1]) });
  const isSearching = text.trim() !== '';
  const found = isSearching
    ? findDestinations(text, all)
    : kind === 'now'
      ? all.filter(isNow)
      : kind === 'all'
        ? all
        : placesFor(kind, all);

  function show(next: Kind) {
    setKind(next);
    setText('');
    setLimit(STEP);
  }

  function open(to: string) {
    // The way there needs a start, and nobody said where that is.
    if (!from) router.push({ pathname: '/place', params: { to } });
    else router.push({ pathname: '/routes', params: { from, to, month, travellers: 1 } });
  }

  const rows = [
    { kind: 'now' as const, title: nowTitle, places: all.filter(isNow) },
    // What is good now comes first in every row.
    ...KINDS.map(({ value, name }) => ({
      kind: value,
      title: name,
      places: placesFor(value, all).sort((a, b) => Number(isNow(b)) - Number(isNow(a))),
    })),
  ].filter(({ places }) => places.length > 0);

  return (
    <Page
      isTab
      title={t('Where to?')}
      head={
        <Field
          label={t('{count} places. Type a name or a state', { count: all.length })}
          icon={<Icon name="search" />}
          value={text}
          onChangeText={setText}
          placeholder="Goa, Kerala, Himachal"
          autoCorrect={false}
          maxLength={40}
          returnKeyType="search"
        />
      }
    >
      {!isSearching && (
        <Tabs
          tabs={[
            {
              value: 'all' as Kind,
              name: 'All',
              icon: (isOn) => (
                <KindIcon kind="any" size={24} tint={isOn ? color.white : undefined} />
              ),
            },
            {
              value: 'now' as Kind,
              name: 'Good now',
              icon: (isOn) => (
                <Icon
                  name={seasonOf(month).icon}
                  size={20}
                  tint={isOn ? color.white : looks.paper.accent}
                />
              ),
            },
            ...KINDS.map(({ value, name }) => ({
              value: value as Kind,
              name,
              icon: (isOn: boolean) => (
                <KindIcon kind={value} size={24} tint={isOn ? color.white : undefined} />
              ),
            })),
          ]}
          selected={kind}
          onSelect={show}
        />
      )}

      {!isSearching && kind === 'all' ? (
        <Animated.View key="rows" entering={FadeIn.duration(260)}>
          {rows.map((row) => (
            <View key={row.kind} style={styles.part}>
              <View style={styles.head}>
                <Txt accessibilityRole="header" size="title" weight="bold" style={styles.title}>
                  {row.title}
                </Txt>
                {row.places.length > 2 && (
                  <Tap
                    accessibilityLabel={`${t('See all')}: ${t(row.title)}`}
                    onPress={() => show(row.kind)}
                    style={styles.all}
                  >
                    <Txt size="small" weight="bold" tone="accent">
                      {t('All {count}', { count: row.places.length })}
                    </Txt>
                    <Icon name="chevronRight" size={18} tint={looks.paper.accent} />
                  </Tap>
                )}
              </View>
              <PhotoRow
                label={row.title}
                options={row.places.slice(0, IN_ROW).map(optionOf)}
                onSelect={open}
              />
            </View>
          ))}
        </Animated.View>
      ) : (
        <Animated.View key={isSearching ? 'found' : kind} entering={FadeIn.duration(260)}>
          <Txt tone="soft" aria-live="polite" style={styles.count}>
            {found.length === 0
              ? 'Fareway does not know this place yet. Try one close to it.'
              : t(found.length === 1 ? '{count} place' : '{count} places', { count: found.length })}
          </Txt>
          <PhotoTiles
            label="Where to?"
            options={found.slice(0, limit).map(optionOf)}
            onSelect={open}
          />
          {found.length > limit && (
            <View style={styles.more}>
              <Button
                quiet
                label={t('Show {count} more', { count: Math.min(STEP, found.length - limit) })}
                onPress={() => setLimit(limit + STEP)}
              />
            </View>
          )}
        </Animated.View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  part: { marginTop: 28, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  title: { flexShrink: 1 },
  all: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  count: { marginTop: 20, marginBottom: 14 },
  more: { marginTop: 28 },
});
