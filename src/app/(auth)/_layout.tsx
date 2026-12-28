import { Stack } from 'expo-router';

import { t } from '@/i18n';
import { color } from '@/theme';

/** Without this, a signed-out visitor starts on the first file, which is google.tsx. */
export const unstable_settings = { anchor: 'sign-in' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: color.green },
      }}
    >
      <Stack.Screen name="sign-in" options={{ title: `${t('Sign in')} | Fareway` }} />
      <Stack.Screen name="sign-up" options={{ title: `${t('Sign up')} | Fareway` }} />
      <Stack.Screen name="forgot" options={{ title: `${t('New password')} | Fareway` }} />
      <Stack.Screen name="google" options={{ title: `${t('Signing in')} | Fareway` }} />
    </Stack>
  );
}
