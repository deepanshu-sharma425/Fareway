import { openURL } from 'expo-linking';
import { usePathname } from 'expo-router';
import * as Updates from 'expo-updates';
import { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { useLanguage } from '@/i18n/language';
import { askTomorrow, findNewApp } from '@/lib/newApp';
import type { NewApp } from '@/lib/newApp';
import { color } from '@/theme';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

/** Someone who comes back to the app many times does not ask the servers every time. */
const WAIT_MS = 5 * 60_000;

/** A restart loses the answers on every other page. */
const SAFE_PAGES = ['/', '/sign-in'];

/** The phone does this by itself when the app starts. This is for an app that stayed open. */
async function download() {
  const { isAvailable, isRollBackToEmbedded } = await Updates.checkForUpdateAsync();
  if (isAvailable || isRollBackToEmbedded) await Updates.fetchUpdateAsync();
}

/** Without a connection there is nothing to say. The app asks again next time. */
const ignore = () => {};

/** Tells people about a new version: one that is already on the phone, or a new file on GitHub. */
export function UpdateSheet() {
  useLanguage();
  const isSafe = SAFE_PAGES.includes(usePathname());
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const [newApp, setNewApp] = useState<NewApp | null>(null);
  const [busy, setBusy] = useState(false);
  /** What the person already answered with "Later". */
  const [later, setLater] = useState<string[]>([]);

  useEffect(() => {
    // In development, the app comes from the computer.
    if (!Updates.isEnabled || __DEV__) return;
    const look = () => {
      const { runtimeVersion } = Updates;
      if (Platform.OS === 'android' && runtimeVersion)
        findNewApp(runtimeVersion).then(setNewApp).catch(ignore);
    };
    look();
    let last = Date.now();
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || Date.now() - last < WAIT_MS) return;
      last = Date.now();
      look();
      download().catch(ignore);
    });
    return () => listener.remove();
  }, []);

  const update = isUpdatePending ? (downloadedUpdate?.updateId ?? 'built in') : undefined;
  const isWanted = (id: string | undefined) => id !== undefined && !later.includes(id);
  const offer = isWanted(newApp?.version) ? 'file' : isWanted(update) ? 'restart' : null;
  // The texts stay the same while the sheet closes.
  const [shown, setShown] = useState(offer);
  if (offer !== null && offer !== shown) setShown(offer);

  function close() {
    if (offer === 'file') askTomorrow().catch(ignore);
    // The new file has the update inside, so one "Later" is enough for both.
    setLater([...later, newApp?.version, update].filter((id) => id !== undefined));
  }

  async function restart() {
    setBusy(true);
    try {
      await Updates.reloadAsync({
        reloadScreenOptions: {
          backgroundColor: color.white,
          spinner: { color: color.green, enabled: true, size: 'medium' },
          fade: true,
        },
      });
    } catch {
      // The phone starts the new version the next time it opens the app.
      setBusy(false);
      close();
    }
  }

  function getFile() {
    if (newApp) openURL(newApp.file).catch(ignore);
    close();
  }

  return (
    <Sheet
      open={isSafe && offer !== null}
      title={shown === 'file' ? 'There is a new Fareway' : 'An update is ready'}
      onClose={close}
    >
      <Txt>
        {shown === 'file'
          ? t(
              'Download version {version} and open the file to install it. Your account and your saved trips stay.',
              { version: newApp?.version ?? '' },
            )
          : 'The new version is already on your phone. It only needs a restart, which takes a few seconds.'}
      </Txt>
      <View style={styles.choice}>
        {shown === 'file' ? (
          <Button label="Download" onPress={getFile} />
        ) : (
          <Button label="Restart now" onPress={restart} busy={busy} />
        )}
        <Button label="Later" onPress={close} quiet />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ choice: { marginTop: 24, gap: 12 } });
