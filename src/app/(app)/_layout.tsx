import { Stack } from 'expo-router';

import { hasServer } from '@/lib/server';
import { SavedTripsProvider } from '@/saved/SavedTripsProvider';
import { color } from '@/theme';

export default function AppLayout() {
  const screens = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
      <Stack.Screen name="index" options={{ title: 'Raasta' }} />
      <Stack.Screen name="routes" options={{ title: 'Routes | Raasta' }} />
      <Stack.Screen name="route" options={{ title: 'Route | Raasta' }} />
      <Stack.Screen name="explore" options={{ title: 'Places in budget | Raasta' }} />
      <Stack.Protected guard={hasServer}>
        <Stack.Screen name="saved" options={{ title: 'Saved trips | Raasta' }} />
      </Stack.Protected>
    </Stack>
  );
  return hasServer ? <SavedTripsProvider>{screens}</SavedTripsProvider> : screens;
}
