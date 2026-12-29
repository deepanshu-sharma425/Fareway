import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { t } from '@/i18n';
import { ease, radius } from '@/theme';

import { Icon } from './Icon';
import { useLook } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** A small number with a button for one less and a button for one more. */
export function Stepper({ label, value, min, max, onChange }: Props) {
  const look = useLook();
  const button = (by: -1 | 1) => {
    const next = value + by;
    const isOpen = next >= min && next <= max;
    return (
      <Tap
        accessibilityLabel={by < 0 ? 'One less' : 'One more'}
        disabled={!isOpen}
        onPress={() => onChange(next)}
        style={[styles.button, { backgroundColor: look.chosen }]}
      >
        <Icon name={by < 0 ? 'minus' : 'plus'} tint={isOpen ? look.ink : look.line} />
      </Tap>
    );
  };
  return (
    <View
      accessibilityLabel={`${t(label)}, ${value}`}
      style={[styles.row, { backgroundColor: look.surface }]}
    >
      <Icon name={value > 1 ? 'users' : 'user'} tint={look.accent} />
      <Txt weight="semibold" style={styles.label}>
        {label}
      </Txt>
      {button(-1)}
      <Animated.View
        key={value}
        accessibilityLiveRegion="polite"
        entering={FadeInDown.duration(240).easing(ease)}
        style={styles.value}
      >
        <Txt size="title" weight="bold" style={styles.number}>
          {String(value)}
        </Txt>
      </Animated.View>
      {button(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    paddingLeft: 18,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.tile,
  },
  label: { flex: 1 },
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { width: 30, alignItems: 'center' },
  number: { fontVariant: ['tabular-nums'] },
});
