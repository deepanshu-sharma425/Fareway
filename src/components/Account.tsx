import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { hasServer } from '@/lib/server';
import { useSession } from '@/session/SessionProvider';

import { AccountSheet } from './AccountSheet';
import { Avatar } from './Avatar';
import { LanguageSwitch } from './LanguageSwitch';
import { Tap } from './Tap';

/** The person in the top bar. Without a server there are no accounts, and so no settings. */
export const Account = () => (hasServer ? <Person /> : <LanguageSwitch short />);

function Person() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        accessibilityLabel="Account and settings"
        style={styles.person}
      >
        <Avatar name={user?.name ?? ''} />
      </Tap>
      <AccountSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  // Larger than the circle, so it is easy to tap. The circle still ends where the text ends.
  person: {
    width: 48,
    height: 48,
    marginRight: -6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
