import { StyleSheet } from 'react-native';

import { isHindi } from '@/i18n';
import { setLanguage } from '@/i18n/language';

import { Tap } from './Tap';
import { Txt } from './Txt';

/** In the other language, so people find it who can't read this one. */
export function LanguageLink() {
  return (
    <Tap
      onPress={() => {
        setLanguage(isHindi() ? 'en' : 'hi').catch(() => {
          // The Hindi texts did not arrive. The app stays as it is.
        });
      }}
      style={styles.link}
    >
      <Txt weight="semibold" tone="accent">
        {isHindi() ? 'Read in English' : 'हिन्दी में पढ़ें'}
      </Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
});
