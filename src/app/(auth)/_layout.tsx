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
        contentStyle: { backgroundColor: color.green },
      }}
    >
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="forgot" />
      <Stack.Screen name="google" />
    </Stack>
  );
}
