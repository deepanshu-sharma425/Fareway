import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { messageOf } from '@/lib/api';
import { useSession } from '@/session/SessionProvider';
import { color, looks, radius } from '@/theme';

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

  function openPage(path: '/about' | '/privacy' | '/updates' | '/credits') {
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
        <Avatar name={user?.name ?? ''} size={56} />
        <View style={styles.names}>
          <Txt weight="bold" size="title" numberOfLines={1} style={styles.white}>
            {user?.name}
          </Txt>
          <Txt size="small" style={styles.email} numberOfLines={1}>
            {user?.email}
          </Txt>
        </View>
      </View>

      <View style={styles.rows}>
        <View style={[styles.row, styles.language]}>
          <Icon name="languages" tint={looks.paper.accent} />
          <Txt weight="semibold">Language</Txt>
          <LanguageSwitch />
        </View>
        {Platform.OS !== 'web' && (
          <Row
            icon="refresh"
            name="Check for updates"
            detail={`v${Constants.expoConfig?.version}`}
            isLink
            onPress={() => openPage('/updates')}
          />
        )}
        <Row
          icon="gallery"
          name="All photos and data"
          isLink
          onPress={() => openPage('/credits')}
        />
        <Row icon="info" name="What Fareway does" isLink onPress={() => openPage('/about')} />
        <Row icon="shield" name="Privacy" isLink onPress={() => openPage('/privacy')} />
      </View>
      <View style={styles.rows}>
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
  detail?: string;
  /** Opens a page. */
  isLink?: boolean;
  isRed?: boolean;
  onPress: () => void;
}

function Row({ icon, name, detail, isLink = false, isRed = false, onPress }: RowProps) {
  const { accent, red, soft } = looks.paper;
  return (
    <Tap accessibilityRole={isLink ? 'link' : 'button'} onPress={onPress} style={styles.row}>
      <View style={[styles.icon, isRed && styles.danger]}>
        <Icon name={icon} size={19} tint={isRed ? red : accent} />
      </View>
      <Txt weight="semibold" tone={isRed ? 'red' : 'ink'} style={styles.names}>
        {name}
      </Txt>
      {detail && (
        <Txt size="small" tone="soft">
          {detail}
        </Txt>
      )}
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
    backgroundColor: color.green,
  },
  names: { flex: 1 },
  rows: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  white: { color: color.white },
  email: { color: looks.sign.soft },
  language: { flexWrap: 'wrap', paddingVertical: 8 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: looks.paper.chosen,
  },
  danger: { backgroundColor: '#FBE9E7' },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14 },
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
