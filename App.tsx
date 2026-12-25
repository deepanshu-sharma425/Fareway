import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { network } from './src/data/network';
import { formatRupees } from './src/engine/prosCons';
import { searchTrip } from './src/engine/searchTrip';
import type { Filter, Month, RankedRoute } from './src/engine/types';

/**
 * A simple test page for the route engine. The real screens replace it in phase 2.
 * It sets no font, so Apple devices show San Francisco.
 */

interface Option<T> {
  value: T;
  name: string;
}

const STARTS = network.places
  .filter((place) => place.roles.includes('start'))
  .map((place) => ({ value: place.id, name: place.name }));
const DESTINATIONS = network.places
  .filter((place) => place.roles.includes('destination'))
  .map((place) => ({ value: place.id, name: place.name }));
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
].map((name, index) => ({ value: (index + 1) as Month, name }));
const TRAVELLERS = [1, 2, 3, 4, 5, 6].map((value) => ({ value, name: String(value) }));
const FILTERS: Option<Filter>[] = [
  { value: 'price', name: 'Price' },
  { value: 'comfort', name: 'Comfort' },
  { value: 'mix', name: 'Mix' },
];

const hoursText = (hours: number) => `${Math.round(hours * 10) / 10} h`;
const countText = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function Choice<T extends string | number>(props: {
  title: string;
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  const { title, options, selected, onSelect } = props;
  return (
    <View style={styles.choice}>
      <Text style={styles.choiceTitle}>{title}</Text>
      <View style={styles.chips}>
        {options.map(({ value, name }) => {
          const isSelected = value === selected;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`${title}: ${name}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(value)}
              style={[styles.chip, isSelected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function RouteCard({ route, isTop }: { route: RankedRoute; isTop: boolean }) {
  const { legs, totals, tags, pros, cons } = route;
  const facts = [
    hoursText(totals.hours),
    countText(totals.changes, 'change'),
    ...(totals.nights.length > 0 ? [countText(totals.nights.length, 'night stay')] : []),
  ];
  return (
    <View style={[styles.card, isTop && styles.cardTop]}>
      {tags.length > 0 && <Text style={styles.tags}>{tags.join(', ')}</Text>}
      <Text style={styles.price}>
        {formatRupees(totals.priceMin)} to {formatRupees(totals.priceMax)}
      </Text>
      <Text style={styles.grey}>Estimate per person. {facts.join(', ')}</Text>
      <View style={styles.legs}>
        {legs.map(({ connection, from, to }) => (
          <Text key={connection.id} style={styles.text}>
            {from.name} to {to.name}: {connection.label}, {hoursText(connection.hours)}
          </Text>
        ))}
      </View>
      {pros.map((note) => (
        <Text key={note.text} style={styles.text}>
          + {note.text}
        </Text>
      ))}
      {cons.map((note) => (
        <Text key={note.text} style={styles.text}>
          − {note.text}
          {note.detail && <Text style={styles.grey}> ({note.detail})</Text>}
        </Text>
      ))}
    </View>
  );
}

export default function App() {
  const [from, setFrom] = useState('delhi');
  const [to, setTo] = useState('leh');
  const [month, setMonth] = useState<Month>(7);
  const [travellers, setTravellers] = useState(1);
  const [filter, setFilter] = useState<Filter>('mix');

  const result = useMemo(
    () => searchTrip(network, { from, to, month, travellers }),
    [from, to, month, travellers],
  );
  const routes = result.top[filter];

  return (
    <ScrollView style={styles.page}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>
            Raasta
          </Text>
          <Text style={styles.subtitle}>Route engine test page</Text>
        </View>
      </View>

      <View style={[styles.content, styles.body]}>
        <Choice title="From" options={STARTS} selected={from} onSelect={setFrom} />
        <Choice title="To" options={DESTINATIONS} selected={to} onSelect={setTo} />
        <Choice title="Month" options={MONTHS} selected={month} onSelect={setMonth} />
        <Choice
          title="Travellers"
          options={TRAVELLERS}
          selected={travellers}
          onSelect={setTravellers}
        />
        <Choice title="Best by" options={FILTERS} selected={filter} onSelect={setFilter} />

        <View style={styles.results}>
          {result.trainMessage && <Text style={styles.message}>{result.trainMessage}</Text>}
          <Text style={styles.grey}>{countText(result.routeCount, 'route')} compared</Text>
          {routes.length === 0 && <Text style={styles.text}>No route this month.</Text>}
          {routes.map((route, index) => (
            <RouteCard
              key={route.legs.map((leg) => leg.connection.id).join()}
              route={route}
              isTop={index === 0}
            />
          ))}
        </View>

        {result.notSuggested.length > 0 && (
          <View style={styles.results}>
            <Text accessibilityRole="header" style={styles.heading}>
              Not suggested this month
            </Text>
            {result.notSuggested.map((item) => (
              <View key={`${item.from.id}-${item.to.id}-${item.reason}`}>
                <Text style={styles.closed}>
                  {item.from.name} to {item.to.name}: {item.status}
                </Text>
                <Text style={styles.text}>
                  {item.labels.join(', ')}. {item.reason}.
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const GREEN = '#0B5D3B';
const YELLOW = '#F6C21C';
const TEXT = '#1B1F1D';
const GREY = '#5C655F';
const LINE = '#D5DAD7';

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20 },
  header: { backgroundColor: GREEN, paddingTop: 40, paddingBottom: 20 },
  title: { color: '#FFFFFF', fontSize: 34, fontWeight: '700' },
  subtitle: { color: '#FFFFFF', fontSize: 16 },
  body: { paddingVertical: 24, gap: 20 },
  choice: { gap: 8 },
  choiceTitle: { color: TEXT, fontSize: 16, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 8,
  },
  chipSelected: { backgroundColor: GREEN, borderColor: GREEN },
  chipText: { color: TEXT, fontSize: 16 },
  chipTextSelected: { color: '#FFFFFF', fontWeight: '600' },
  results: { gap: 12, marginTop: 8 },
  message: { color: TEXT, fontSize: 18, fontWeight: '600' },
  heading: { color: TEXT, fontSize: 20, fontWeight: '700' },
  card: { borderWidth: 1, borderColor: LINE, borderRadius: 8, padding: 16, gap: 4 },
  cardTop: { borderTopWidth: 8, borderTopColor: YELLOW },
  tags: { color: GREEN, fontSize: 15, fontWeight: '600' },
  price: { color: TEXT, fontSize: 24, fontWeight: '700' },
  legs: { marginVertical: 8, gap: 4 },
  text: { color: TEXT, fontSize: 16, lineHeight: 23 },
  grey: { color: GREY, fontSize: 15, lineHeight: 22 },
  closed: { color: '#B3261E', fontSize: 16, fontWeight: '600' },
});
