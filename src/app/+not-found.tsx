import { Link, Stack } from 'expo-router';

import { Page } from '@/components/Page';
import { textStyle } from '@/components/Txt';

export default function NotFound() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found | Fareway' }} />
      <Page title="This road ends here" subtitle="The page does not exist, or it has moved.">
        <Link
          replace
          href="/"
          style={[textStyle({ weight: 'medium', tone: 'green' }), { paddingVertical: 12 }]}
        >
          Go to the start
        </Link>
      </Page>
    </>
  );
}
