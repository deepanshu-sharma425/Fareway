import { Linking, StyleSheet, View } from 'react-native';

import type { BookingLink } from '@/lib/booking';
import { looks, radius } from '@/theme';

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
      <View style={styles.icon}>
        <Icon name={icon} size={21} tint={looks.paper.accent} />
      </View>
      <View style={styles.texts}>
        <Txt weight="semibold">{text}</Txt>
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
    minHeight: 72,
    padding: 12,
    paddingRight: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radius.tile,
    backgroundColor: looks.paper.surface,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: looks.paper.ground,
  },
  texts: { flex: 1 },
});
