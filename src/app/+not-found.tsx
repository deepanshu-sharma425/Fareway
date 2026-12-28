import { Page } from '@/components/Page';
import { TextLink } from '@/components/TextLink';

export default function NotFound() {
  return (
    <Page title="This road ends here" subtitle="The page does not exist, or it has moved.">
      <TextLink replace href="/">
        Go to the start
      </TextLink>
    </Page>
  );
}
