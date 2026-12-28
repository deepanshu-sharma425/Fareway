import { Platform, Share } from 'react-native';

/** Opens the share sheet. Browsers without one copy the link. */
export async function shareLink(
  text: string,
  url: string,
): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (Platform.OS !== 'web') {
      await Share.share({ message: `${text} ${url}` });
      return 'shared';
    }
    if (typeof navigator.share === 'function') {
      await navigator.share({ text, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch (error) {
    // The person closed the share sheet.
    if (error instanceof Error && error.name === 'AbortError') return 'shared';
    return 'failed';
  }
}
