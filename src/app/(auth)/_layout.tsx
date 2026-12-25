import { Stack } from 'expo-router';

import { color } from '@/theme';

/** Without this, a signed-out visitor starts on the first file, which is google.tsx. */
export const unstable_settings = { anchor: 'sign-in' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: color.paper },
      }}
    >
      <Stack.Screen name="sign-in" options={{ title: 'Sign in | Raasta' }} />
      <Stack.Screen name="sign-up" options={{ title: 'Sign up | Raasta' }} />
      <Stack.Screen name="google" options={{ title: 'Signing in | Raasta' }} />
    </Stack>
  );
}
