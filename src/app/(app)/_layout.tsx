import { Stack } from 'expo-router';

import { hasServer } from '@/lib/server';
import { SavedTripsProvider } from '@/saved/SavedTripsProvider';
import { color } from '@/theme';

export default function AppLayout() {
  const screens = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
      <Stack.Screen name="index" options={{ title: 'Fareway' }} />
      <Stack.Screen name="routes" options={{ title: 'Routes | Fareway' }} />
      <Stack.Screen name="route" options={{ title: 'Route | Fareway' }} />
      <Stack.Screen name="plan" options={{ title: 'Choose a place | Fareway' }} />
      <Stack.Screen name="picks" options={{ title: 'Your best trips | Fareway' }} />
      <Stack.Screen name="trip" options={{ title: 'Trip costs | Fareway' }} />
      <Stack.Screen name="explore" options={{ title: 'Places in budget | Fareway' }} />
      <Stack.Protected guard={hasServer}>
        <Stack.Screen name="saved" options={{ title: 'Saved trips | Fareway' }} />
      </Stack.Protected>
    </Stack>
  );
  return hasServer ? <SavedTripsProvider>{screens}</SavedTripsProvider> : screens;
}
