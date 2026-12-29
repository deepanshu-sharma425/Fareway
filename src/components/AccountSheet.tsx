import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { messageOf } from '@/lib/api';
import { useSession } from '@/session/SessionProvider';
import { looks, radius } from '@/theme';

import { Avatar } from './Avatar';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { LanguageSwitch } from './LanguageSwitch';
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

  function openPage(path: '/about' | '/privacy') {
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
        <Avatar name={user?.name ?? ''} size={52} />
        <View style={styles.names}>
          <Txt weight="bold">{user?.name}</Txt>
          <Txt size="small" tone="soft" numberOfLines={1}>
            {user?.email}
          </Txt>
        </View>
      </View>

      <View style={styles.rows}>
        <View style={styles.row}>
          <Icon name="languages" tint={looks.paper.accent} />
          <Txt weight="semibold">Language</Txt>
          <LanguageSwitch />
        </View>
        <Row icon="info" name="What Fareway does" isLink onPress={() => openPage('/about')} />
        <Row icon="shield" name="Privacy" isLink onPress={() => openPage('/privacy')} />
        <Row icon="signOut" name="Sign out" onPress={signOut} />
        {isSure ? (
          <Animated.View entering={FadeIn.duration(240)} style={styles.sure}>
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
          <Row icon="trash" name="Delete account" isRed onPress={() => setIsSure(true)} />
        )}
      </View>
    </Sheet>
  );
}

interface RowProps {
  icon: IconName;
  name: string;
  /** Opens a page. */
  isLink?: boolean;
  isRed?: boolean;
  onPress: () => void;
}

function Row({ icon, name, isLink = false, isRed = false, onPress }: RowProps) {
  const { accent, red, soft } = looks.paper;
  return (
    <Tap accessibilityRole={isLink ? 'link' : 'button'} onPress={onPress} style={styles.row}>
      <Icon name={icon} tint={isRed ? red : accent} />
      <Txt weight="semibold" tone={isRed ? 'red' : 'ink'} style={styles.names}>
        {name}
      </Txt>
      {isLink && <Icon name="chevronRight" size={20} tint={soft} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  person: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  names: { flex: 1 },
  rows: { marginTop: 8 },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 14 },
  sure: {
    marginTop: 4,
    paddingTop: 16,
    paddingBottom: 6,
    paddingHorizontal: 18,
    borderRadius: radius.tile,
    backgroundColor: '#FBE9E7',
  },
  action: { minHeight: 48, justifyContent: 'center' },
  choice: { flexDirection: 'row', gap: 32 },
});
