import Svg, { Path } from 'react-native-svg';

import type { Interest } from '@/engine/types';

import { useLook } from './Look';

const SHAPES: Record<Interest | 'any' | 'own', string> = {
  mountain: 'M2 24 11 8l5 8.500L19 12l7 12ZM8.300 13l2.700 2 2.600-2',
  snow: 'M14 3v22M4.500 8.500l19 11M23.500 8.500l-19 11M11 5l3 3 3-3M11 23l3-3 3 3',
  beach:
    'M14 24V9M4 13a10 9 0 0 1 20 0ZM9.500 13C9.500 8 11.500 5 14 4c2.500 1 4.500 4 4.500 9M3 24h22',
  nature: 'M14 25V11M14 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14ZM14 13.500l3-3M7 25h14',
  adventure: 'M2.500 24 14 5l11.500 19ZM10 24l4-7.500 4 7.500',
  heritage: 'M4 24V9h4v3h4V9h4v3h4V9h4v15ZM11 24v-5a3 3 0 0 1 6 0v5',
  spiritual: 'M4 24h20M7 24v-7h14v7M9 17c0-6 5-7 5-12 0 5 5 6 5 12M14 5V2',
  food: 'M3 14h22a11 10 0 0 1-22 0ZM10 10c-1.500-2 1.500-3 0-5M16 10c-1.500-2 1.500-3 0-5M10 25.500h8',
  lively: 'M4 24V13h6v11M10 24V5h8v19M18 24V10h6v14M2.500 24h23M14 9.500v1M14 14.500v1M14 19v1',
  quiet: 'M23 17.500A10 10 0 1 1 11.500 4.500a8.500 8.500 0 0 0 11.500 13Z',
  close:
    'M14 25s8-7.500 8-13.500a8 8 0 0 0-16 0C6 17.500 14 25 14 25ZM14 14.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  any: 'M14 25a11 11 0 1 0 0-22 11 11 0 0 0 0 22ZM18.500 9.500l-2.700 6.300-6.300 2.700 2.700-6.300Z',
  own: 'M14 24C6 18 3.500 14.500 3.500 10.500A5.300 5.300 0 0 1 14 8.500a5.300 5.300 0 0 1 10.500 2C24.500 14.500 22 18 14 24Z',
};

/** A small line drawing for everything that a person can like. */
export function KindIcon(props: { kind: keyof typeof SHAPES; size?: number; tint?: string }) {
  const { kind, size = 30, tint } = props;
  const { accent } = useLook();
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden>
      <Path
        d={SHAPES[kind]}
        stroke={tint ?? accent}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
