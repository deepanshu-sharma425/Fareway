import { useState } from 'react';
import { PhotoViewer } from './PhotoViewer';

import type { Photo } from '@/data/photos';
import { t } from '@/i18n';

import { TextLink } from './TextLink';
import { Txt } from './Txt';

/** The licences ask for the name of the photographer and a link. */
export function PhotoCredits({ photos }: { photos: readonly Photo[] }) {
  const [initial, open] = useState<number | null>(null);
  return (
    <>
      <Txt size="small" tone="soft">
        {t('Photos by')}{' '}
        {photos.map(({ by, license, page }, index) => (
          <Txt
            key={page}
            size="small"
            tone="soft"
            accessibilityRole="button"
            onPress={() => open(index)}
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
      {initial !== null && (
        <PhotoViewer photos={photos} initial={initial} onClose={() => open(null)} />
      )}
      <TextLink href="/credits">All photos and data</TextLink>
    </>
  );
}
