import { StyleSheet, View } from 'react-native';

import { color } from '@/theme';

import { Arrow } from './Arrow';
import { Tap } from './Tap';
import { TravelLine } from './TravelLine';
import { Txt } from './Txt';

interface Props {
  label: string;
  onPress: () => void;
  busy?: boolean;
}

export function Button({ label, onPress, busy = false }: Props) {
  return (
    <Tap onPress={onPress} disabled={busy} aria-busy={busy} style={styles.button}>
      <Txt weight="semibold" tone="paper">
        {label}
      </Txt>
      {busy ? (
        <View style={styles.busy}>
          <TravelLine active={false} busy />
        </View>
      ) : (
        <Arrow to="right" tint={color.paper} />
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: color.green,
    borderRadius: 6,
  },
  busy: { width: 48 },
});
