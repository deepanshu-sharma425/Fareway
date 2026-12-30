import { Easing } from 'react-native-reanimated';

/** The green and yellow of an Indian highway sign, on white paper with one ink. */
export const color = {
  white: '#FFFFFF',
  ink: '#142923',
  green: '#074C40',
  yellow: '#FFCA45',
} as const;

/** The colours of everything that lies on one background. */
export interface Look {
  ground: string;
  ink: string;
  soft: string;
  line: string;
  /** The ground of tiles, inputs and small buttons. */
  surface: string;
  /** The ground of the chosen one. */
  chosen: string;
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
    surface: '#F2F7F5',
    chosen: '#D9F1E8',
    accent: color.green,
    red: '#B3261E',
    button: color.green,
    onButton: color.white,
    dot: color.yellow,
  },
  sign: {
    ground: color.green,
    ink: color.white,
    soft: '#C8DED3',
    line: '#427F72',
    surface: '#145D50',
    chosen: '#206D5D',
    accent: color.yellow,
    red: '#FFC9C2',
    button: color.yellow,
    onButton: color.ink,
    dot: color.white,
  },
} satisfies Record<string, Look>;

/** The corners. Everything that lies in something else is less round than what it lies in. */
export const radius = { tag: 8, control: 14, tile: 18, photo: 22, panel: 28 } as const;
/** For what floats over the page. */
export const shadow = '0 6px 24px rgba(10, 40, 26, 0.14)';

/** The bar at the top of every page, below the clock. */
export const BAR = 56;
/** The bar with the main pages at the bottom of a phone. */
export const TABS = 70;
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
