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
  /** White with a green edge, for the second choice on a screen. */
  quiet?: boolean;
}

export function Button({ label, onPress, busy = false, quiet = false }: Props) {
  const tone = quiet ? 'green' : 'paper';
  return (
    <Tap
      onPress={onPress}
      disabled={busy}
      aria-busy={busy}
      style={[styles.button, quiet && styles.quiet]}
    >
      <Txt weight="semibold" tone={tone} style={styles.label}>
        {label}
      </Txt>
      {busy ? (
        <View style={styles.busy}>
          <TravelLine active={false} busy />
        </View>
      ) : (
        <Arrow to="right" tint={color[tone]} />
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    backgroundColor: color.green,
    borderRadius: 6,
  },
  quiet: { backgroundColor: color.paper, borderWidth: 1.5, borderColor: color.green },
  label: { flexShrink: 1 },
  busy: { width: 48 },
});
