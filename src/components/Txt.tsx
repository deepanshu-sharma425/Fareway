import { Platform, Text } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';

import { color } from '@/theme';

const SIZES = {
  display: { fontSize: 34, lineHeight: 42, letterSpacing: -1 },
  title: { fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

type Weight = 'regular' | 'medium' | 'semibold';

const WEIGHTS: Record<Weight, TextStyle> =
  Platform.OS === 'android'
    ? {
        regular: { fontFamily: 'Inter_400Regular' },
        medium: { fontFamily: 'Inter_500Medium' },
        semibold: { fontFamily: 'Inter_600SemiBold' },
      }
    : {
        regular: { fontWeight: '400' },
        medium: { fontWeight: '500' },
        semibold: { fontWeight: '600' },
      };

export interface TextLook {
  size?: keyof typeof SIZES;
  weight?: Weight;
  tone?: 'ink' | 'soft' | 'green' | 'red' | 'paper';
}

export const textStyle = ({ size = 'body', weight = 'regular', tone = 'ink' }: TextLook) => ({
  ...SIZES[size],
  ...WEIGHTS[weight],
  color: color[tone],
});

export function Txt({ size, weight, tone, style, ...props }: TextProps & TextLook) {
  return <Text style={[textStyle({ size, weight, tone }), style]} {...props} />;
}
