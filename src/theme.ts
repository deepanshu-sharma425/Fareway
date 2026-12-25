import { Easing } from 'react-native-reanimated';

/** White paper, one ink and the green and yellow of an Indian road sign. */
export const color = {
  paper: '#FFFFFF',
  ink: '#121614',
  soft: '#66706A',
  line: '#DFE4E1',
  green: '#0B5D3B',
  yellow: '#F6C21C',
  red: '#B3261E',
} as const;

/** Side margin of every screen. */
export const GUTTER = 24;
/** From this window width on, the map sits next to the form. */
export const WIDE = 860;

/** Everything starts fast and settles softly. Reanimated follows the "reduce motion" setting. */
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
