import { Image } from 'expo-image';
import { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';

import type { Photo } from '@/data/photos';

/** The free host refuses files for a few seconds when many people open the app at once. */
const MAX_TRIES = 3;
const WAIT_MS = 3000;

interface Props {
  photo: Photo;
  /** large is for a photo as wide as the page. */
  size?: 'small' | 'large';
  /** For a box that grows. The phone would load the photo again for each new size. */
  isGrowing?: boolean;
  fit?: 'contain' | 'cover';
  style?: StyleProp<ViewStyle>;
}

/** A photo that fills its box. Until it is there, the box has the main colour of the photo. */
export function Picture({ photo, size = 'small', isGrowing = false, fit = 'cover', style }: Props) {
  const large = size === 'large' && photo.large;
  const [failed, setFailed] = useState(0);
  return (
    <View style={[styles.box, { backgroundColor: photo.tint }, style]}>
      <Image
        key={failed}
        source={large || photo.small}
        // The small one is often there already, from the card that opened the page.
        placeholder={large ? photo.small : null}
        placeholderContentFit={fit}
        // On the web expo-image forgets alt, but not this.
        accessibilityLabel={photo.alt}
        contentFit={fit}
        onError={() => {
          if (failed < MAX_TRIES) setTimeout(() => setFailed(failed + 1), WAIT_MS * 2 ** failed);
        }}
        allowDownscaling={!isGrowing}
        transition={isGrowing ? 0 : 260}
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
