import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Txt } from '@/components/Txt';
import { fonts } from '@/fonts';
import { hasServer } from '@/lib/server';
import { useSavedStart } from '@/lib/start';
import { SessionProvider, useSession } from '@/session/SessionProvider';
import { color, GUTTER } from '@/theme';

SplashScreen.preventAutoHideAsync();

/** Without this, the default grey shows between two screens. */
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: color.paper,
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
        <Txt accessibilityRole="header" size="display" weight="medium">
          Something broke
        </Txt>
        <Txt tone="soft">
          It is not your fault.{hasServer && ' Your account and saved trips are safe.'}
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
  const [fontsLoaded, fontError] = useFonts(fonts);
  const isReady = !isLoading && !savedStart.isLoading && (fontsLoaded || fontError !== null);
  const canOpenApp = user !== null || !hasServer;

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  if (!isReady) return <View style={styles.page} />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: styles.page, title: 'Fareway' }}>
      <Stack.Protected guard={canOpenApp}>
        <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!canOpenApp}>
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.paper },
  broken: { justifyContent: 'center', alignItems: 'center', padding: GUTTER },
  message: { width: '100%', maxWidth: 400, gap: 16 },
});
