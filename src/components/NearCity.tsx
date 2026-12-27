import { StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Place } from '@/engine/types';
import { cityText } from '@/lib/cities';
import { ease } from '@/theme';

import { Button } from './Button';
import { Txt } from './Txt';

interface Props {
  /** For example "You are near". The name of the city comes after it. */
  text: string;
  city: Place;
  onStart: (city: Place) => void;
}

/** A location or an AI can be wrong, so the person confirms the city. */
export function NearCity({ text, city, onStart }: Props) {
  return (
    <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={styles.near}>
      <Txt size="title">
        {text}{' '}
        <Txt size="title" weight="bold">
          {cityText(city)}
        </Txt>
        .
      </Txt>
      <Button label={`Start from ${city.name}`} onPress={() => onStart(city)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  near: { gap: 16 },
});
