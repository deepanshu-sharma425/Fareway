import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Tap } from './Tap';

interface Props {
  label: string;
  onPress: () => void;
  isLink?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

/** A small round button for the top bar. Its ground is dark enough for a photo in the snow. */
export function RoundButton({ label, onPress, isLink = false, disabled, children }: Props) {
  return (
    <Tap
      accessibilityRole={isLink ? 'link' : 'button'}
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      style={styles.round}
    >
      {children}
    </Tap>
  );
}

const styles = StyleSheet.create({
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(7, 52, 34, 0.72)',
  },
});
