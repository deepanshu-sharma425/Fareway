import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { LANGUAGES, setLanguage, useLanguage } from '@/i18n/language';
import { radius } from '@/theme';

import { useLook } from './Look';
import { Tap } from './Tap';
import { Txt } from './Txt';

/** Each language in its own letters, so people find theirs who can't read the other one. */
export function LanguageSwitch({ short = false }: { short?: boolean }) {
  const language = useLanguage();
  const look = useLook();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('Language')}
      style={[styles.both, { backgroundColor: look.surface }]}
    >
      {LANGUAGES.map(({ value, name, shortName }) => {
        const isSelected = value === language;
        return (
          <Tap
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={name}
            aria-checked={isSelected}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => {
              setLanguage(value).catch(() => {
                // The Hindi texts did not arrive. The app stays as it is.
              });
            }}
            style={[styles.one, isSelected && { backgroundColor: look.button }]}
          >
            <Txt size="small" weight="bold" tone={isSelected ? 'onButton' : 'ink'}>
              {short ? shortName : name}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  both: { marginLeft: 'auto', padding: 3, flexDirection: 'row', borderRadius: radius.control },
  one: {
    height: 34,
    minWidth: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
});
