import Svg, { Path } from 'react-native-svg';

import type { Mode } from '@/engine/types';

import { useLook } from './Look';

/** Drawings from Lucide (lucide.dev), ISC License, Copyright (c) Lucide Contributors. */
const SHAPES = {
  flight:
    'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.500L13 8 4.800 6.200c-.5-.1-.9.1-1.100.5l-.3.5c-.2.5-.1 1 .3 1.300L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.500 5.300c.3.4.8.5 1.300.3l.5-.2c.4-.3.6-.7.5-1.200Z',
  train:
    'M8 3.100V7a4 4 0 0 0 8 0V3.100M9 15l-1-1M15 15l1-1M9 19c-2.800 0-5-2.200-5-5v-4a8 8 0 0 1 16 0v4c0 2.800-2.200 5-5 5ZM8 19l-2 3M16 19l2 3',
  bus: 'M8 6v6M15 6v6M2 12h19.600M18 18h3s.5-1.700.8-2.800c.1-.4.2-.8.2-1.200s-.1-.8-.2-1.200l-1.400-5C20.100 6.800 19.100 6 18 6H4a2 2 0 0 0-2 2v10h3M9 18h5M5 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  car: 'M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.700-1.500-1.900C18.700 10.600 16 10 16 10s-1.300-1.400-2.200-2.300c-.5-.4-1.100-.7-1.800-.7H5c-.6 0-1.100.4-1.400.9l-1.400 2.900A3.700 3.700 0 0 0 2 12v4c0 .6.4 1 1 1h2M9 17h6M5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  hotel: 'M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9',
  search: 'M3 11a8 8 0 1 0 16 0 8 8 0 1 0-16 0M21 21l-4.340-4.340',
  locate:
    'M2 12h3M19 12h3M12 2v3M12 19v3M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  out: 'M7 7h10v10M7 17 17 7',
  home: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
} as const;

export type IconName = keyof typeof SHAPES;

/** A taxi is a car on the road, too. */
export const modeIcon = (mode: Mode): IconName => (mode === 'taxi' ? 'car' : mode);

export function Icon({ name, size = 22, tint }: { name: IconName; size?: number; tint?: string }) {
  const { ink } = useLook();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Path
        d={SHAPES[name]}
        stroke={tint ?? ink}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
