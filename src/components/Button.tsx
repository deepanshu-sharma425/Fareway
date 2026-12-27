import { StyleSheet, View } from 'react-native';

import { Arrow } from './Arrow';
import { useLook } from './Look';
import { Tap } from './Tap';
import { TravelLine } from './TravelLine';
import { Txt } from './Txt';

interface Props {
  label: string;
  onPress: () => void;
  busy?: boolean;
  /** Only an edge, for the second choice on a screen. */
  quiet?: boolean;
}

export function Button({ label, onPress, busy = false, quiet = false }: Props) {
  const look = useLook();
  const tone = quiet ? 'ink' : 'onButton';
  return (
    <Tap
      onPress={onPress}
      disabled={busy}
      aria-busy={busy}
      style={[
        styles.button,
        quiet ? [styles.quiet, { borderColor: look.ink }] : { backgroundColor: look.button },
      ]}
    >
      <Txt weight="bold" tone={tone} style={styles.label}>
        {label}
      </Txt>
      {busy ? (
        <View style={styles.busy}>
          <TravelLine active={false} busy tint={look[tone]} />
        </View>
      ) : (
        <Arrow to="right" tint={look[tone]} />
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 58,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderRadius: 8,
  },
  quiet: { borderWidth: 2 },
  label: { flexShrink: 1, fontSize: 18 },
  busy: { width: 48 },
});
