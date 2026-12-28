import { Stack } from 'expo-router';

import { hasServer } from '@/lib/server';
import { useOpenedReminder } from '@/reminders/phone';
import { SavedTripsProvider } from '@/saved/SavedTripsProvider';
import { color } from '@/theme';

/** The first page is always at the bottom, also when a link opens another one. Home leads there. */
export const unstable_settings = { anchor: 'index' };

/** The pages that ask something are green. Without this, white shows while they open. */
const sign = { backgroundColor: color.green };

export default function AppLayout() {
  useOpenedReminder();
  const screens = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: color.white },
        // The next question comes from the right, on Android too.
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ contentStyle: sign }} />
      <Stack.Screen name="place" options={{ contentStyle: sign }} />
      <Stack.Screen name="route" />
      <Stack.Screen name="plan" options={{ contentStyle: sign }} />
      <Stack.Screen name="compare" options={{ contentStyle: sign }} />
      <Stack.Screen name="picks" options={{ animation: 'fade_from_bottom' }} />
      {/* A small photo grows into the photo of these pages, so the page itself stands still. */}
      <Stack.Screen name="routes" options={{ animation: 'fade' }} />
      <Stack.Screen name="trip" options={{ animation: 'fade' }} />
      <Stack.Screen name="explore" />
      <Stack.Screen name="credits" />
      <Stack.Protected guard={hasServer}>
        <Stack.Screen name="saved" />
      </Stack.Protected>
    </Stack>
  );
  return hasServer ? <SavedTripsProvider>{screens}</SavedTripsProvider> : screens;
}
