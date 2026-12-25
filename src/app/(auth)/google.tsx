import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { useSession } from '@/session/SessionProvider';
import { GUTTER } from '@/theme';

/** Google sends the person back here, with a code or with the reason why it did not work. */
export default function GoogleReturn() {
  const { code, error } = useLocalSearchParams<{ code?: string; error?: string }>();
  const { finishGoogle } = useSession();

  useEffect(() => {
    const leave = (problem: string) =>
      router.dismissTo({ pathname: '/sign-in', params: { google: problem } });
    // When it works, the guard in the root layout opens the app.
    if (code) finishGoogle(code).catch(() => leave('failed'));
    else if (error) leave(error);
    else router.dismissTo('/sign-in');
  }, [code, error, finishGoogle]);

  return (
    <View style={styles.page}>
      <View style={styles.content} accessibilityLiveRegion="polite">
        <Txt size="title" weight="medium">
          Signing you in
        </Txt>
        <TravelLine active={false} busy />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: GUTTER },
  content: { width: '100%', maxWidth: 240, gap: 16 },
});
