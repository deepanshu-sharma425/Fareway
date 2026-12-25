import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { messageOf } from '@/saved/SavedTripsProvider';
import { useSession } from '@/session/SessionProvider';
import { color } from '@/theme';

import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Txt } from './Txt';

export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, signOut, deleteAccount } = useSession();
  const [isSure, setIsSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  function close() {
    setIsSure(false);
    setProblem('');
    onClose();
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteAccount();
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} title="Your account" onClose={close}>
      <Txt size="title" weight="medium">
        {user?.name}
      </Txt>
      <Txt tone="soft">{user?.email}</Txt>

      <View style={styles.actions}>
        <Tap onPress={signOut} style={styles.action}>
          <Txt weight="medium">Sign out</Txt>
        </Tap>
        {isSure ? (
          <Animated.View entering={FadeIn.duration(240)}>
            <Txt>This deletes your account and your saved trips. You can not undo it.</Txt>
            <View style={styles.choice}>
              <Tap onPress={remove} disabled={busy} aria-busy={busy} style={styles.action}>
                <Txt weight="medium" tone="red">
                  Delete for good
                </Txt>
              </Tap>
              <Tap onPress={() => setIsSure(false)} disabled={busy} style={styles.action}>
                <Txt weight="medium">Keep it</Txt>
              </Tap>
            </View>
            {problem !== '' && (
              <Txt size="small" tone="red" accessibilityLiveRegion="polite">
                {problem}
              </Txt>
            )}
          </Animated.View>
        ) : (
          <Tap onPress={() => setIsSure(true)} style={styles.action}>
            <Txt weight="medium" tone="red">
              Delete account
            </Txt>
          </Tap>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: 20, paddingTop: 8, borderTopWidth: 1, borderTopColor: color.line },
  action: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  choice: { flexDirection: 'row', gap: 32 },
});
