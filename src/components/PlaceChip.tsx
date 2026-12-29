import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PLACE_PHOTOS } from '@/data/photos';
import { t } from '@/i18n';
import { findDestinations } from '@/lib/cities';
import { DESTINATIONS } from '@/lib/trip';

import { Chip } from './Chip';
import { Field } from './Field';
import { Icon } from './Icon';
import { Options } from './Options';
import { Picture } from './Picture';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

/** So many at once. The rest comes up when the person types. */
const SHOWN = 20;

/** The goal of the trip. A tap opens all places, with a search. */
export function PlaceChip(props: {
  /** Nobody travels to where they are. */
  from: string;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const { from, selected, onSelect } = props;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const title = 'Where are you going?';

  const all = DESTINATIONS.filter(({ id }) => id !== from);
  const found =
    text.trim() === ''
      ? [...all].sort((a, b) => t(a.name).localeCompare(t(b.name)))
      : findDestinations(text, all);

  function close() {
    setOpen(false);
    setText('');
  }

  return (
    <>
      <Chip
        title={title}
        icon="flag"
        text={DESTINATIONS.find(({ id }) => id === selected)?.name ?? ''}
        onPress={() => setOpen(true)}
      />
      <Sheet open={open} title={title} onClose={close}>
        <Field
          label={t('{count} places. Type a name or a state', { count: all.length })}
          icon={<Icon name="search" />}
          value={text}
          onChangeText={setText}
          autoCorrect={false}
          maxLength={40}
        />
        <View style={styles.found}>
          <Options
            label={title}
            options={found.slice(0, SHOWN).map(({ id, name, state }) => ({
              value: id,
              name,
              detail: state === name ? undefined : state,
              icon: <Picture photo={PLACE_PHOTOS[id]} style={styles.photo} />,
            }))}
            selected={selected}
            onSelect={(id) => {
              onSelect(id);
              close();
            }}
          />
          {found.length === 0 && (
            <Txt aria-live="polite">Fareway does not know this place yet. Try one close to it.</Txt>
          )}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  found: { marginTop: 14 },
  photo: { width: 52, height: 44, marginLeft: -6, borderRadius: 10 },
});
