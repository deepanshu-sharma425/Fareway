import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';
import { ease } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** The one button behaviour of the app: it gives way a little while the finger is down. */
export function Tap(props: Props) {
  const { style, disabled, onPressIn, children, accessibilityLabel: label, ...others } = props;
  const pressed = useSharedValue(0);
  const give = useAnimatedStyle(() => ({
    opacity: 1 - pressed.get() * 0.22,
    transform: [{ scale: 1 - pressed.get() * 0.03 }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label && t(label)}
      disabled={disabled}
      onPressIn={(event) => {
        pressed.set(withTiming(1, { duration: 80 }));
        onPressIn?.(event);
      }}
      onPressOut={() => pressed.set(withTiming(0, { duration: 260, easing: ease }))}
      style={[style, give]}
      {...others}
    >
      {children}
    </AnimatedPressable>
  );
}
