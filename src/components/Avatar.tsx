import { StyleSheet, View } from 'react-native';

import { initialOf } from '@/lib/account';
import { color } from '@/theme';

import { Txt } from './Txt';

/** The first letter of the name in a circle, yellow like the dot of the logo. */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      {/* The circle does not grow with the text size of the phone. */}
      <Txt weight="bold" allowFontScaling={false} style={styles.letter}>
        {initialOf(name)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.yellow },
  letter: { color: color.ink },
});
