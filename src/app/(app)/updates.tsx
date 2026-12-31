import Constants from 'expo-constants';
import { openURL } from 'expo-linking';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Page } from '@/components/Page';
import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { t } from '@/i18n';
import { checkUpdates } from '@/lib/checkUpdates';
import type { UpdateResult } from '@/lib/checkUpdates';
import { color, looks, radius } from '@/theme';

const messages = {
  checking: 'Checking for updates…',
  current: 'Fareway is up to date.',
  failed: 'Could not finish checking. Check your connection and try again.',
  unavailable: 'Updates are available in the installed release app.',
  restart: 'An update is ready',
};

export default function UpdatesPage() {
  const { isUpdatePending } = Updates.useUpdates();
  const [result, setResult] = useState<UpdateResult | 'checking'>('checking');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void checkUpdates(isUpdatePending).then(setResult);
  }, [isUpdatePending]);
  const status =
    typeof result === 'object'
      ? result
      : isUpdatePending && result !== 'checking'
        ? 'restart'
        : result;
  async function act() {
    setBusy(true);
    try {
      if (typeof status === 'object') await openURL(status.file);
      else if (status === 'restart') await Updates.reloadAsync();
      else {
        setResult('checking');
        setResult(await checkUpdates(isUpdatePending));
      }
    } catch {
      setResult('failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page
      title="Check for updates"
      subtitle={`Fareway  ·  v${Updates.runtimeVersion ?? Constants.expoConfig?.version}`}
    >
      <View style={styles.card}>
        <View style={styles.badge}>
          <Icon name={status === 'current' ? 'check' : 'refresh'} size={34} tint={color.green} />
        </View>
        <Txt accessibilityLiveRegion="polite" weight="bold" size="title" style={styles.text}>
          {typeof status === 'object'
            ? t(
                'Download version {version} and open the file to install it. Your account and your saved trips stay.',
                { version: status.version },
              )
            : messages[status]}
        </Txt>
        {status === 'checking' ? (
          <TravelLine active={false} busy />
        ) : (
          status !== 'unavailable' && (
            <Button
              busy={busy}
              onPress={act}
              label={
                typeof status === 'object'
                  ? 'Download'
                  : status === 'restart'
                    ? 'Restart now'
                    : status === 'failed'
                      ? 'Try again'
                      : 'Check again'
              }
            />
          )
        )}
      </View>
    </Page>
  );
}
const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 24,
    gap: 24,
    borderRadius: radius.panel,
    backgroundColor: looks.paper.surface,
  },
  badge: {
    alignSelf: 'center',
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 38,
    backgroundColor: color.yellow,
  },
  text: { textAlign: 'center' },
});
