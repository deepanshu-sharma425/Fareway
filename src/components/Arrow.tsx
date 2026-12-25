import Svg, { Path } from 'react-native-svg';

import { color } from '@/theme';

export function Arrow({ to, tint = color.ink }: { to: 'left' | 'right'; tint?: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Path
        d={to === 'left' ? 'M19 11H3M9.5 4.5 3 11l6.5 6.5' : 'M3 11h16M12.5 4.5 19 11l-6.5 6.5'}
        stroke={tint}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
