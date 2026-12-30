import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Place } from '@/engine/types';
import { t } from '@/i18n';
import { ease, radius } from '@/theme';

import { Icon } from './Icon';
import { Landmark, hasLandmark } from './Landmark';
import { useLook } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  illustrated?: boolean;
  label: string;
  cities: readonly Place[];
  /** Id of the city from the last visit. */
  selected: string | null;
  onSelect: (city: Place) => void;
}

/** Many short answers as small buttons, so they all fit on one page. */
export function CityNames({ label, cities, selected, onSelect, illustrated }: Props) {
  const look = useLook();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale > 1.1;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t(label)} style={styles.names}>
      {cities.map((city, index) => {
        const isSelected = city.id === selected;
        const showArt = illustrated && hasLandmark(city.id);
        return (
          <Animated.View
            key={city.id}
            style={[
              styles.cell,
              illustrated && !showArt && isSelected && styles.lastCity,
              showArt && { width: compact ? '50%' : '33.3333%' },
            ]}
            entering={FadeInDown.duration(420)
              .delay(120 + index * 20)
              .easing(ease)}
          >
            <Tap
              accessibilityRole="radio"
              accessibilityLabel={city.name}
              aria-checked={isSelected}
              onPress={() => onSelect(city)}
              style={[
                styles.name,
                showArt && styles.featured,
                { backgroundColor: isSelected ? look.button : look.surface },
              ]}
            >
              {showArt && <Landmark id={city.id} selected={isSelected} />}
              {isSelected && !showArt && <Icon name="pin" size={18} tint={look.onButton} />}
              <Txt
                size={showArt ? 'small' : 'body'}
                style={styles.label}
                weight="semibold"
                tone={isSelected ? 'onButton' : 'ink'}
              >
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
  names: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  lastCity: { width: '100%' },
  cell: { padding: 4, maxWidth: '100%' },
  featured: {
    flexDirection: 'column',
    justifyContent: 'center',
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 2,
    gap: 4,
  },
  label: { flexShrink: 1, textAlign: 'center' },
  name: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.control,
  },
});
