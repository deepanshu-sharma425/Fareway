import { Easing } from 'react-native-reanimated';

/** The green and yellow of an Indian highway sign, on white paper with one ink. */
export const color = {
  white: '#FFFFFF',
  ink: '#121614',
  green: '#0B5D3B',
  yellow: '#F6C21C',
} as const;

/** The colours of everything that lies on one background. */
export interface Look {
  ground: string;
  ink: string;
  soft: string;
  line: string;
  /** Links, inputs and the chosen option. */
  accent: string;
  red: string;
  button: string;
  onButton: string;
  /** The dot that travels along lines. */
  dot: string;
}

/** Results are on paper. Everything that asks something is a green road sign. */
export const looks = {
  paper: {
    ground: color.white,
    ink: color.ink,
    soft: '#5F6963',
    line: '#DFE4E1',
    accent: color.green,
    red: '#B3261E',
    button: color.green,
    onButton: color.white,
    dot: color.yellow,
  },
  sign: {
    ground: color.green,
    ink: color.white,
    soft: '#BCD6C9',
    line: '#3D7F63',
    accent: color.yellow,
    red: '#FFC9C2',
    button: color.yellow,
    onButton: color.ink,
    dot: color.white,
  },
} satisfies Record<string, Look>;

/** Side margin of every screen. */
export const GUTTER = 24;
/** Questions stay inside a column of this width. */
export const COLUMN = 720;
/** Results use this width on a computer, for photos next to each other. */
export const WIDE_COLUMN = 1120;
/** From this window width on, a page has more than one column. */
export const WIDE = 860;

/** Everything starts fast and settles softly. Reanimated follows the "reduce motion" setting. */
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
