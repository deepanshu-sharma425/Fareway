import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { messageOf } from '@/lib/api';
import { useStart } from '@/lib/start';
import { useSession } from '@/session/SessionProvider';
import { looks } from '@/theme';

import { Avatar } from './Avatar';
import { LanguageSwitch } from './LanguageSwitch';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Txt } from './Txt';

export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, signOut, deleteAccount } = useSession();
  const start = useStart();
  const [isSure, setIsSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  function close() {
    setIsSure(false);
    setProblem('');
    onClose();
  }

  function openPage(path: '/saved' | '/compare' | '/privacy') {
    close();
    router.push(path);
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
    <Sheet open={open} title="Settings" onClose={close}>
      <View style={styles.person}>
        <Avatar name={user?.name ?? ''} size={44} />
        <View style={styles.names}>
          <Txt weight="bold">{user?.name}</Txt>
          <Txt tone="soft" numberOfLines={1}>
            {user?.email}
          </Txt>
        </View>
      </View>

      <View style={styles.actions}>
        <Tap accessibilityRole="link" onPress={() => openPage('/saved')} style={styles.action}>
          <Txt weight="semibold" tone="accent">
            Saved trips
          </Txt>
        </Tap>
        {start && (
          <Tap accessibilityRole="link" onPress={() => openPage('/compare')} style={styles.action}>
            <Txt weight="semibold" tone="accent">
              Find a route
            </Txt>
          </Tap>
        )}
        <View style={styles.language}>
          <Txt weight="semibold">Language</Txt>
          <LanguageSwitch />
        </View>
        <Tap accessibilityRole="link" onPress={() => openPage('/privacy')} style={styles.action}>
          <Txt weight="semibold">Privacy</Txt>
        </Tap>
        <Tap onPress={signOut} style={styles.action}>
          <Txt weight="semibold">Sign out</Txt>
        </Tap>
        {isSure ? (
          <Animated.View entering={FadeIn.duration(240)}>
            <Txt>This deletes your account and your saved trips. You can not undo it.</Txt>
            <View style={styles.choice}>
              <Tap onPress={remove} disabled={busy} aria-busy={busy} style={styles.action}>
                <Txt weight="semibold" tone="red">
                  Delete for good
                </Txt>
              </Tap>
              <Tap onPress={() => setIsSure(false)} disabled={busy} style={styles.action}>
                <Txt weight="semibold">Keep it</Txt>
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
            <Txt weight="semibold" tone="red">
              Delete account
            </Txt>
          </Tap>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  names: { flex: 1 },
  actions: { marginTop: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: looks.paper.line },
  action: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  language: { flexDirection: 'row', alignItems: 'center' },
  choice: { flexDirection: 'row', gap: 32 },
});
