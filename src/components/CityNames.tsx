import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Place } from '@/engine/types';
import { t } from '@/i18n';
import { ease, radius } from '@/theme';

import { Icon } from './Icon';
import { useLook } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  label: string;
  cities: readonly Place[];
  /** Id of the city from the last visit. */
  selected: string | null;
  onSelect: (city: Place) => void;
}

/** Many short answers as small buttons, so they all fit on one page. */
export function CityNames({ label, cities, selected, onSelect }: Props) {
  const look = useLook();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t(label)} style={styles.names}>
      {cities.map((city, index) => {
        const isSelected = city.id === selected;
        return (
          <Animated.View
            key={city.id}
            entering={FadeInDown.duration(420)
              .delay(120 + index * 20)
              .easing(ease)}
          >
            <Tap
              accessibilityRole="radio"
              accessibilityLabel={city.name}
              aria-checked={isSelected}
              onPress={() => onSelect(city)}
              style={[styles.name, { backgroundColor: isSelected ? look.button : look.surface }]}
            >
              {isSelected && <Icon name="pin" size={18} tint={look.onButton} />}
              <Txt weight="semibold" tone={isSelected ? 'onButton' : 'ink'}>
                {city.name}
              </Txt>
            </Tap>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  name: {
    height: 46,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.control,
  },
});
