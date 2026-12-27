import { Platform, Text } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';

import type { Look } from '@/theme';

import { useLook } from './Look';

/** Large text with little space between the lines. In a tighter line, Android cuts the g and the y. */
export const tight = (fontSize: number, lineHeight: number) => ({
  fontSize,
  lineHeight:
    Platform.OS === 'android' ? Math.max(lineHeight, Math.ceil(fontSize * 1.17)) : lineHeight,
});

const SIZES = {
  /** The one question on a page. */
  hero: { ...tight(44, 48), letterSpacing: -1.2 },
  display: { fontSize: 32, lineHeight: 39, letterSpacing: -0.7 },
  title: { fontSize: 23, lineHeight: 30, letterSpacing: -0.3 },
  body: { fontSize: 17, lineHeight: 25 },
  small: { fontSize: 15, lineHeight: 21 },
} satisfies Record<string, TextStyle>;

type Weight = 'regular' | 'semibold' | 'bold';

const WEIGHTS: Record<Weight, TextStyle> =
  Platform.OS === 'android'
    ? {
        regular: { fontFamily: 'Inter_400Regular' },
        semibold: { fontFamily: 'Inter_600SemiBold' },
        bold: { fontFamily: 'Inter_700Bold' },
      }
    : {
        regular: { fontWeight: '400' },
        semibold: { fontWeight: '600' },
        bold: { fontWeight: '700' },
      };

export interface TextLook {
  size?: keyof typeof SIZES;
  weight?: Weight;
  tone?: 'ink' | 'soft' | 'accent' | 'red' | 'onButton';
}

export const textStyle = (
  look: Look,
  { size = 'body', weight = 'regular', tone = 'ink' }: TextLook = {},
) => ({
  ...SIZES[size],
  ...WEIGHTS[weight],
  color: look[tone],
});

export function Txt({ size, weight, tone, style, ...props }: TextProps & TextLook) {
  const look = useLook();
  return <Text style={[textStyle(look, { size, weight, tone }), style]} {...props} />;
}
