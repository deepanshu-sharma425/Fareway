import { Image } from 'expo-image';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';

import type { Photo } from '@/data/photos';

interface Props {
  photo: Photo;
  /** large is for a photo as wide as the page. */
  size?: 'small' | 'large';
  style?: StyleProp<ViewStyle>;
}

/** A photo that fills its box. Until it is there, the box has the main colour of the photo. */
export function Picture({ photo, size = 'small', style }: Props) {
  const large = size === 'large' && photo.large;
  return (
    <View style={[styles.box, { backgroundColor: photo.tint }, style]}>
      <Image
        source={large || photo.small}
        // The small one is often there already, from the card that opened the page.
        placeholder={large ? photo.small : null}
        placeholderContentFit="cover"
        // On the web expo-image forgets alt, but not this.
        accessibilityLabel={photo.alt}
        contentFit="cover"
        transition={260}
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
