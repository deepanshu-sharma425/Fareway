import { Platform, StyleSheet, Text } from 'react-native';
import type { StyleProp, TextProps, TextStyle } from 'react-native';

import { isHindi, t } from '@/i18n';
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

/**
 * Inter has no Hindi letters. Android takes those from its own font, in the weight given here.
 *
 * Never 700 on Android: React Native then looks for a file with _bold at the end of its name, does
 * not find one, and shows Roboto. Inter_700Bold is bold already.
 */
const WEIGHTS: Record<Weight, TextStyle> =
  Platform.OS === 'android'
    ? {
        regular: { fontFamily: 'Inter_400Regular', fontWeight: '400' },
        semibold: { fontFamily: 'Inter_600SemiBold', fontWeight: '600' },
        bold: { fontFamily: 'Inter_700Bold', fontWeight: '600' },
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

/** Hindi letters hang from a line and have signs above and below, so they need more room. */
export function roomForHindi<Style extends StyleProp<TextStyle>>(style: Style) {
  if (!isHindi()) return style;
  const { fontSize = 17, lineHeight = 0 } = StyleSheet.flatten(style) ?? {};
  const room = { letterSpacing: 0, lineHeight: Math.max(lineHeight, Math.ceil(fontSize * 1.4)) };
  return [style, room];
}

/** Shows its text in the language of the person. A text with a value in it needs t() before. */
export function Txt({ size, weight, tone, style, children, ...props }: TextProps & TextLook) {
  const look = useLook();
  return (
    <Text style={roomForHindi([textStyle(look, { size, weight, tone }), style])} {...props}>
      {typeof children === 'string' ? t(children) : children}
    </Text>
  );
}
