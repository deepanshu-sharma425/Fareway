import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ease } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** The one button behaviour of the app: it fades a little while the finger is down. */
export function Tap({ style, disabled, onPressIn, children, ...props }: Props) {
  const pressed = useSharedValue(0);
  const fade = useAnimatedStyle(() => ({ opacity: 1 - pressed.get() * 0.45 }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={(event) => {
        pressed.set(withTiming(1, { duration: 80 }));
        onPressIn?.(event);
      }}
      onPressOut={() => pressed.set(withTiming(0, { duration: 260, easing: ease }))}
      style={[style, fade]}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}
