import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { LANGUAGES, setLanguage, useLanguage } from '@/i18n/language';

import { Tap } from './Tap';
import { Txt } from './Txt';

/** Each language in its own letters, so people find theirs who can't read the other one. */
export function LanguageSwitch({ short = false }: { short?: boolean }) {
  const language = useLanguage();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('Language')} style={styles.both}>
      {LANGUAGES.map(({ value, name, shortName }) => {
        const isSelected = value === language;
        return (
          <Tap
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={name}
            aria-checked={isSelected}
            onPress={() => {
              setLanguage(value).catch(() => {
                // The Hindi texts did not arrive. The app stays as it is.
              });
            }}
            style={styles.one}
          >
            <Txt weight={isSelected ? 'bold' : 'regular'} tone={isSelected ? 'accent' : 'soft'}>
              {short ? shortName : name}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

const PADDING = 9;

const styles = StyleSheet.create({
  // The words end where the text of the page ends, not the space around them.
  both: { flexDirection: 'row', marginLeft: 'auto', marginRight: -PADDING },
  one: { height: 48, paddingHorizontal: PADDING, justifyContent: 'center' },
});
