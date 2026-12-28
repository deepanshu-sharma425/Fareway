import { Stack } from 'expo-router';

import { t } from '@/i18n';
import { hasServer } from '@/lib/server';
import { SavedTripsProvider } from '@/saved/SavedTripsProvider';
import { color } from '@/theme';

/** The pages that ask something are green. Without this, white shows while they open. */
const sign = { backgroundColor: color.green };

export default function AppLayout() {
  const screens = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: color.white },
        // The next question comes from the right, on Android too.
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Fareway', contentStyle: sign }} />
      <Stack.Screen
        name="place"
        options={{ title: `${t('Your place')} | Fareway`, contentStyle: sign }}
      />
      <Stack.Screen name="route" options={{ title: `${t('Route')} | Fareway` }} />
      <Stack.Screen
        name="plan"
        options={{ title: `${t('Plan a trip')} | Fareway`, contentStyle: sign }}
      />
      <Stack.Screen
        name="compare"
        options={{ title: `${t('Where to')} | Fareway`, contentStyle: sign }}
      />
      <Stack.Screen
        name="picks"
        options={{ title: `${t('Your best trips')} | Fareway`, animation: 'fade_from_bottom' }}
      />
      {/* A small photo grows into the photo of these pages, so the page itself stands still. */}
      <Stack.Screen
        name="routes"
        options={{ title: `${t('Routes')} | Fareway`, animation: 'fade' }}
      />
      <Stack.Screen
        name="trip"
        options={{ title: `${t('Trip costs')} | Fareway`, animation: 'fade' }}
      />
      <Stack.Screen name="explore" options={{ title: `${t('Places in budget')} | Fareway` }} />
      <Stack.Screen name="credits" options={{ title: `${t('Photos and data')} | Fareway` }} />
      <Stack.Protected guard={hasServer}>
        <Stack.Screen name="saved" options={{ title: `${t('Saved trips')} | Fareway` }} />
      </Stack.Protected>
    </Stack>
  );
  return hasServer ? <SavedTripsProvider>{screens}</SavedTripsProvider> : screens;
}
