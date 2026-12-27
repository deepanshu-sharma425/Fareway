import { Stack } from 'expo-router';

import { hasServer } from '@/lib/server';
import { SavedTripsProvider } from '@/saved/SavedTripsProvider';
import { color } from '@/theme';

/** The pages that ask something are green. Without this, white shows while they open. */
const sign = { backgroundColor: color.green };

export default function AppLayout() {
  const screens = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.white } }}>
      <Stack.Screen name="index" options={{ title: 'Fareway', contentStyle: sign }} />
      <Stack.Screen name="place" options={{ title: 'Your place | Fareway', contentStyle: sign }} />
      <Stack.Screen name="routes" options={{ title: 'Routes | Fareway' }} />
      <Stack.Screen name="route" options={{ title: 'Route | Fareway' }} />
      <Stack.Screen name="plan" options={{ title: 'Plan a trip | Fareway', contentStyle: sign }} />
      <Stack.Screen name="compare" options={{ title: 'Where to | Fareway', contentStyle: sign }} />
      <Stack.Screen name="picks" options={{ title: 'Your best trips | Fareway' }} />
      <Stack.Screen name="trip" options={{ title: 'Trip costs | Fareway' }} />
      <Stack.Screen name="explore" options={{ title: 'Places in budget | Fareway' }} />
      <Stack.Screen name="credits" options={{ title: 'Photos and data | Fareway' }} />
      <Stack.Protected guard={hasServer}>
        <Stack.Screen name="saved" options={{ title: 'Saved trips | Fareway' }} />
      </Stack.Protected>
    </Stack>
  );
  return hasServer ? <SavedTripsProvider>{screens}</SavedTripsProvider> : screens;
}
