import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Place } from '@/engine/types';
import { t } from '@/i18n';
import { ease } from '@/theme';

import { ChosenDot } from './Options';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  label: string;
  cities: readonly Place[];
  /** Id of the city from the last visit. */
  selected: string | null;
  onSelect: (city: Place) => void;
}

/** Many short answers: the names run on like words in a text, so they all fit on one page. */
export function CityNames({ label, cities, selected, onSelect }: Props) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t(label)} style={styles.names}>
      {cities.map((city, index) => {
        const isSelected = city.id === selected;
        return (
          <Animated.View
            key={city.id}
            entering={FadeInDown.duration(420)
              .delay(120 + index * 24)
              .easing(ease)}
          >
            <Tap
              accessibilityRole="radio"
              aria-checked={isSelected}
              onPress={() => onSelect(city)}
              style={styles.name}
            >
              <Txt weight="bold" tone={isSelected ? 'accent' : 'ink'} style={styles.text}>
                {city.name}
              </Txt>
              {isSelected && <ChosenDot />}
            </Tap>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  names: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  name: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 25, lineHeight: 32, letterSpacing: -0.4 },
});
