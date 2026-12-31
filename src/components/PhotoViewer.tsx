import { useRef, useState } from 'react';
import { FlatList, Linking, Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Photo } from '@/data/photos';
import { t } from '@/i18n';
import { color } from '@/theme';

import { Arrow } from './Arrow';
import { Icon } from './Icon';
import { OnSign } from './Look';
import { Picture } from './Picture';
import { RoundButton } from './RoundButton';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface Props {
  photos: readonly Photo[];
  initial: number;
  onClose: () => void;
}

/** Only decode the current image and nearby pages, even in the full catalogue. */
export function PhotoViewer({ photos, initial, onClose }: Props) {
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(initial);
  const list = useRef<FlatList<Photo>>(null);
  const current = photos[index];
  function go(next: number) {
    list.current?.scrollToIndex({ index: next, animated: false });
    setIndex(next);
  }
  if (!current) return null;
  return (
    <Modal visible onRequestClose={onClose} animationType="fade" statusBarTranslucent>
      <OnSign>
        <View style={[styles.viewer, { paddingTop: top + 10, paddingBottom: bottom + 12 }]}>
          <View style={styles.row}>
            <Txt
              weight="bold"
              accessibilityLiveRegion="polite"
            >{`${index + 1} / ${photos.length}`}</Txt>
            <RoundButton label="Close" onPress={onClose}>
              <Icon name="close" />
            </RoundButton>
          </View>
          <View
            style={styles.pages}
            onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
          >
            {height > 0 && (
              <FlatList
                key={width}
                ref={list}
                style={styles.pages}
                data={photos}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                initialScrollIndex={index}
                initialNumToRender={2}
                windowSize={3}
                keyExtractor={(photo) => photo.page}
                getItemLayout={(_, i) => ({ length: width, offset: i * width, index: i })}
                onScroll={(event) =>
                  setIndex(
                    Math.max(
                      0,
                      Math.min(
                        photos.length - 1,
                        Math.round(event.nativeEvent.contentOffset.x / width),
                      ),
                    ),
                  )
                }
                scrollEventThrottle={32}
                renderItem={({ item }) => (
                  <Picture
                    photo={item}
                    size="large"
                    fit="contain"
                    style={{ width, height, backgroundColor: 'transparent' }}
                  />
                )}
              />
            )}
          </View>
          <View style={styles.details}>
            <Txt weight="bold" numberOfLines={3}>
              {current.alt}
            </Txt>
            <Txt
              tone="soft"
              size="small"
              numberOfLines={2}
            >{`${current.by}  ·  ${current.license}`}</Txt>
          </View>
          <View style={styles.row}>
            <Tap
              accessibilityRole="link"
              onPress={() => Linking.openURL(current.page)}
              style={styles.source}
            >
              <Txt size="small" tone="accent" weight="semibold">
                Photo source
              </Txt>
              <Icon name="out" tint={color.yellow} size={16} />
            </Tap>
            <View style={styles.arrows}>
              {index > 0 && (
                <RoundButton label="Previous photo" onPress={() => go(index - 1)}>
                  <Arrow to="left" />
                </RoundButton>
              )}
              {index < photos.length - 1 && (
                <RoundButton label="Next photo" onPress={() => go(index + 1)}>
                  <Arrow to="right" />
                </RoundButton>
              )}
            </View>
          </View>
        </View>
      </OnSign>
    </Modal>
  );
}

export function SeeImages({
  count,
  onPress,
  bottom,
}: {
  count: number;
  onPress: () => void;
  bottom: number;
}) {
  return (
    <Tap onPress={onPress} accessibilityLabel={t('See images')} style={[styles.open, { bottom }]}>
      <Icon name="gallery" size={18} tint={color.white} />
      <Txt
        size="small"
        weight="semibold"
        style={styles.white}
      >{`${t('See images')} · ${count}`}</Txt>
    </Tap>
  );
}
const styles = StyleSheet.create({
  viewer: { flex: 1, backgroundColor: '#071C19', gap: 12 },
  pages: { flex: 1 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  details: { gap: 4, paddingHorizontal: 20 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48 },
  arrows: { flexDirection: 'row', gap: 14 },
  open: {
    position: 'absolute',
    right: 16,
    borderRadius: 24,
    minHeight: 44,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(4,30,25,0.86)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  white: { color: color.white },
});
