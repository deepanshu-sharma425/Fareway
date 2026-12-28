import { Linking } from 'react-native';

import type { Photo } from '@/data/photos';
import { t } from '@/i18n';

import { TextLink } from './TextLink';
import { Txt } from './Txt';

/** The licences ask for the name of the photographer and a link. */
export function PhotoCredits({ photos }: { photos: readonly Photo[] }) {
  return (
    <>
      <Txt size="small" tone="soft">
        {t('Photos by')}{' '}
        {photos.map(({ by, license, page }, index) => (
          <Txt
            key={page}
            size="small"
            tone="soft"
            accessibilityRole="link"
            onPress={() => Linking.openURL(page)}
          >
            {index > 0 && ', '}
            <Txt size="small" tone="accent">
              {by}
            </Txt>{' '}
            ({license})
          </Txt>
        ))}
        .
      </Txt>
      <TextLink href="/credits">All photos and data</TextLink>
    </>
  );
}
