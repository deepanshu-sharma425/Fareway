import { StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Place } from '@/engine/types';
import { t } from '@/i18n';
import { cityText } from '@/lib/cities';
import { ease } from '@/theme';

import { Button } from './Button';
import { Txt } from './Txt';

interface Props {
  /** For example "You are near {city}." */
  text: string;
  note?: string;
  city: Place;
  onStart: (city: Place) => void;
}

/** A location or an AI can be wrong, so the person confirms the city. */
export function NearCity({ text, note, city, onStart }: Props) {
  const [before, after = ''] = t(text).split('{city}');
  return (
    <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.near}>
      <Txt size="title">
        {before}
        <Txt size="title" weight="bold">
          {cityText(city)}
        </Txt>
        {after}
      </Txt>
      {note && <Txt tone="soft">{note}</Txt>}
      <Button
        label={t('Start from {city}', { city: t(city.name) })}
        onPress={() => onStart(city)}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  near: { gap: 16 },
});
