import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useLook } from './Look';
import { Txt } from './Txt';

/** The way from a ring to a dot, the same as on the app icon. */
export function Logo({ height = 32 }: { height?: number }) {
  const { ink, ground, accent } = useLook();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Fareway"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Svg width={(height * 734) / 784} height={height} viewBox="148 123 734 784" aria-hidden>
        <Path
          d="M276 778 471 481 748 256"
          stroke={ink}
          strokeWidth={92}
          strokeLinejoin="round"
          fill="none"
        />
        <Circle cx={276} cy={778} r={97} fill={ground} stroke={ink} strokeWidth={62} />
        <Circle cx={748} cy={256} r={133} fill={accent} />
      </Svg>
      <Txt maxFontSizeMultiplier={1.2} weight="bold" size="title" style={{ letterSpacing: -0.8 }}>
        Fareway
      </Txt>
    </View>
  );
}
