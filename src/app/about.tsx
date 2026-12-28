import { TextLink } from '@/components/TextLink';
import { Part, TextPage } from '@/components/TextPage';
import { Txt } from '@/components/Txt';
import { metadataOf } from '@/lib/metadata';
import { useHome } from '@/session/SessionProvider';

export const generateMetadata = () =>
  metadataOf(
    'What Fareway does',
    'Fareway is a trip planner for travellers in India: where to go, how to get there, and what it costs.',
  );

/** Everyone can read this without an account. Google asks for such a page, and it is the home page there. */
export default function About() {
  const home = useHome();
  return (
    <TextPage title="What Fareway does" subtitle="Fareway plans trips for travellers in India.">
      <Part title="Where to go">
        <Txt>
          Say how many days you have, what you can spend and what you like. Fareway shows three
          trips that fit, in India or abroad, and says why.
        </Txt>
      </Part>
      <Part title="How to get there">
        <Txt>
          It compares train, bus, flight and taxi for the whole way, and also tells you the bad
          parts, such as a night on a bus or a road that is closed in winter.
        </Txt>
      </Part>
      <Part title="What it costs">
        <Txt>
          Travel, hotel, food and visa in one sum. Many prices are our own estimates, so check them
          before you book. Fareway sells nothing.
        </Txt>
      </Part>
      <Part title="Each day, and together">
        <Txt>
          You get a plan for each day. Friends can vote on a trip through a link, without an
          account.
        </Txt>
      </Part>
      <Part title="Why you sign in">
        <Txt>
          Your account keeps the trips that you save. If you sign in with Google, we get your name,
          your email address and the number of your Google account. We use them only for your
          account.
        </Txt>
        <TextLink href="/privacy">What Fareway stores about you</TextLink>
        {home === '/sign-in' && <TextLink href="/sign-up">Create an account</TextLink>}
      </Part>
    </TextPage>
  );
}
