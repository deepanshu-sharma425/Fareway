import Svg, { Path } from 'react-native-svg';

import { useLook } from './Look';

/** As thick as the letters, like the arrows on a road sign. */
export function Arrow({ to, tint }: { to: 'left' | 'right'; tint?: string }) {
  const { ink } = useLook();
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Path
        d={to === 'left' ? 'M19 11H3.500M10 4 3 11l7 7' : 'M3 11h15.500M12 4l7 7-7 7'}
        stroke={tint ?? ink}
        strokeWidth={2.4}
      />
    </Svg>
  );
}
