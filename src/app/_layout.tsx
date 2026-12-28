import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { DefaultTheme, SplashScreen, Stack, ThemeProvider, usePathname } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { PageTitle } from '@/components/PageTitle';
import { Txt } from '@/components/Txt';
import { UpdateSheet } from '@/components/UpdateSheet';
import { fonts } from '@/fonts';
import { useLanguage, useSavedLanguage } from '@/i18n/language';
import { hasServer } from '@/lib/server';
import { useSavedStart } from '@/lib/start';
import { useLinkedPage } from '@/session/linkedPage';
import { SessionProvider, useSession } from '@/session/SessionProvider';
import { color, GUTTER } from '@/theme';

SplashScreen.preventAutoHideAsync();

/** Without this, the default grey shows between two screens. */
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: color.white,
    primary: color.green,
    text: color.ink,
  },
};

/** Shown in place of a white screen when something breaks. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hide();
    console.error(error);
  }, [error]);

  return (
    <View style={[styles.page, styles.broken]}>
      <View style={styles.message}>
        <Txt accessibilityRole="header" size="display" weight="bold">
          Something broke
        </Txt>
        <Txt tone="soft">
          {hasServer
            ? 'It is not your fault. Your account and saved trips are safe.'
            : 'It is not your fault.'}
        </Txt>
        <Button label="Try again" onPress={retry} />
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <SessionProvider>
        <StatusBar style="dark" />
        <NavigationBar style="dark" />
        <Screens />
      </SessionProvider>
    </ThemeProvider>
  );
}

function Screens() {
  const { isLoading, user } = useSession();
  const savedStart = useSavedStart();
  const savedLanguage = useSavedLanguage();
  const language = useLanguage();
  const [fontsLoaded, fontError] = useFonts(fonts);
  const isReady =
    !isLoading &&
    !savedStart.isLoading &&
    !savedLanguage.isLoading &&
    (fontsLoaded || fontError !== null);
  const canOpenApp = user !== null || !hasServer;
  useLinkedPage(!isReady, canOpenApp);
  // Their text is in the HTML, so Google can read them without running the app.
  const path = usePathname();
  const isInHtml = Platform.OS === 'web' && (path === '/about' || path === '/privacy');

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  if (!isReady && !isInHtml) return <View style={styles.page} />;

  return (
    <>
      {/* Every text is written again in the new language. */}
      <Fragment key={language}>
        <PageTitle />
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.page }}>
          <Stack.Protected guard={canOpenApp}>
            <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
          </Stack.Protected>
          <Stack.Protected guard={!canOpenApp}>
            <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
          </Stack.Protected>
          {/* Friends open this from a link, with or without an account. */}
          <Stack.Screen name="together" />
          <Stack.Screen name="about" />
          <Stack.Screen name="privacy" />
        </Stack>
      </Fragment>
      {isReady && <UpdateSheet />}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.white },
  broken: { justifyContent: 'center', alignItems: 'center', padding: GUTTER },
  message: { width: '100%', maxWidth: 400, gap: 16 },
});
