import { Linking, StyleSheet, View } from 'react-native';

import type { BookingLink } from '@/lib/booking';
import { looks } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  icon: IconName;
  text: string;
  detail?: string;
  link: BookingLink;
}

/** Opens the site that sells this ticket or room. */
export function BookingRow({ icon, text, detail, link }: Props) {
  return (
    <Tap
      accessibilityRole="link"
      accessibilityLabel={[text, detail, link.site].filter(Boolean).join(', ')}
      onPress={() => Linking.openURL(link.url)}
      style={styles.row}
    >
      <Icon name={icon} />
      <View style={styles.texts}>
        <Txt>{text}</Txt>
        {Boolean(detail) && (
          <Txt size="small" tone="soft">
            {detail}
          </Txt>
        )}
        <Txt size="small" weight="semibold" tone="accent">
          {link.site}
        </Txt>
      </View>
      <Icon name="out" size={20} tint={looks.paper.accent} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: looks.paper.line,
  },
  texts: { flex: 1 },
});
