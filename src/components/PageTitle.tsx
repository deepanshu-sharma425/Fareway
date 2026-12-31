import { usePathname } from 'expo-router';
import Head from 'expo-router/head';

import { t } from '@/i18n';

function titleOf(path: string): string | null {
  switch (path) {
    case '/':
      return null;
    case '/place':
      return t('Your place');
    case '/plan':
      return t('Plan a trip');
    case '/compare':
      return t('Where to');
    case '/picks':
      return t('Your best trips');
    case '/explore':
      return t('Places in budget');
    case '/trip':
      return t('Trip costs');
    case '/routes':
      return t('Routes');
    case '/route':
      return t('Route');
    case '/saved':
      return t('Saved trips');
    case '/updates':
      return t('Check for updates');
    case '/credits':
      return t('Photos and data');
    case '/together':
      return t('Vote on a trip');
    case '/about':
      return t('What Fareway does');
    case '/privacy':
      return t('Privacy');
    case '/sign-in':
      return t('Sign in');
    case '/sign-up':
      return t('Sign up');
    case '/forgot':
      return t('New password');
    case '/google':
      return t('Signing in');
    default:
      return t('Not found');
  }
}

/** The name in the browser tab. Expo Router does not take it from the options of a screen. */
export function PageTitle() {
  const title = titleOf(usePathname());
  return (
    <Head>
      <title>{title ? `${title} | Fareway` : 'Fareway'}</title>
    </Head>
  );
}
