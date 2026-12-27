import Svg, { Path } from 'react-native-svg';

import type { PlaceTag } from '@/engine/types';

import { useLook } from './Look';

const SHAPES: Record<PlaceTag | 'any', string> = {
  mountain: 'M2 24 11 8l5 8.5L19 12l7 12ZM8.3 13l2.7 2 2.6-2',
  beach:
    'M14 24V9M4 13a10 9 0 0 1 20 0ZM9.5 13C9.5 8 11.500 5 14 4c2.500 1 4.500 4 4.500 9M3 24h22',
  heritage: 'M4 24V9h4v3h4V9h4v3h4V9h4v15ZM11 24v-5a3 3 0 0 1 6 0v5',
  spiritual: 'M4 24h20M7 24v-7h14v7M9 17c0-6 5-7 5-12 0 5 5 6 5 12M14 5V2',
  weekend:
    'M14 25s8-7.500 8-13.500a8 8 0 0 0-16 0C6 17.500 14 25 14 25ZM14 14.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  any: 'M14 25a11 11 0 1 0 0-22 11 11 0 0 0 0 22ZM18.500 9.500l-2.700 6.300-6.300 2.700 2.700-6.300Z',
};

/** A small line drawing for each kind of place. */
export function KindIcon({ kind }: { kind: PlaceTag | null }) {
  const { accent } = useLook();
  return (
    <Svg width={30} height={30} viewBox="0 0 28 28" fill="none" aria-hidden>
      <Path
        d={SHAPES[kind ?? 'any']}
        stroke={accent}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
