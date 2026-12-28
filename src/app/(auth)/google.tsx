import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { SignPage } from '@/components/Page';
import { TravelLine } from '@/components/TravelLine';
import { Txt } from '@/components/Txt';
import { ApiError } from '@/lib/api';
import { useSession } from '@/session/SessionProvider';

/** Google sends the person back here, with a code or with the reason why it did not work. */
export default function GoogleReturn() {
  const { code, error } = useLocalSearchParams<{ code?: string; error?: string }>();
  const { finishGoogle } = useSession();

  useEffect(() => {
    const leave = (problem: string) =>
      router.dismissTo({ pathname: '/sign-in', params: { google: problem } });
    // When it works, the guard in the root layout opens the app.
    if (code)
      finishGoogle(code).catch((problem: unknown) =>
        leave(problem instanceof ApiError && problem.status === 409 ? 'password' : 'failed'),
      );
    else if (error) leave(error);
    else router.dismissTo('/sign-in');
  }, [code, error, finishGoogle]);

  return (
    <SignPage>
      <View style={styles.content} accessibilityLiveRegion="polite">
        <Txt size="title" weight="bold">
          Signing you in
        </Txt>
        <TravelLine active={false} busy />
      </View>
    </SignPage>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 240,
    alignSelf: 'center',
    justifyContent: 'center',
    gap: 16,
  },
});
