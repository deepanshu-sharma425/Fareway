import { router } from 'expo-router';

/** Closes the pages in between, so nobody walks back through them. */
export function goHome() {
  // The vote page lies over all the others, and it has to go first.
  if (router.canDismiss()) router.dismissAll();
  router.dismissTo('/');
}
