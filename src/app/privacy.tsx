import { TextLink } from '@/components/TextLink';
import { Part, TextPage } from '@/components/TextPage';
import { Txt } from '@/components/Txt';
import { metadataOf } from '@/lib/metadata';

const CONTACT = 'https://github.com/deepanshu-sharma425/Fareway/issues';

export const generateMetadata = () =>
  metadataOf('Privacy', 'What Fareway stores about you, and how you delete it.');

/** Says only what the code does. A change in src/server or in the services needs a change here. */
export default function Privacy() {
  return (
    <TextPage title="Privacy" subtitle="What Fareway stores about you, and how you delete it.">
      <Part title="What we store">
        <Txt>
          Your name, your email address and a fingerprint of your password. Nobody can read the
          password from it.
        </Txt>
        <Txt>
          With Google we get your name, your email address and the number of your Google account. We
          never see your Google password.
        </Txt>
        <Txt>
          We use what comes from Google only to sign you in and to show your name, also to friends
          when you start a vote. Only the services under “Who helps us” get it from us.
        </Txt>
        <Txt>
          The trips that you save. If you ask for a reminder, only your phone knows the day. It does
          not go to our server.
        </Txt>
        <Txt>
          The votes on a trip, with the names that people type. Everyone with the link can see them.
          They are deleted after 60 days.
        </Txt>
        <Txt>
          We count how often someone tries to sign in or asks the AI, so nobody can misuse it. For
          that we store a code in place of your email or network address.
        </Txt>
      </Part>
      <Part title="Where you are">
        <Txt>
          Your exact position never leaves your device. The app only uses it to find the nearest
          city, and only when you tap the button.
        </Txt>
        <Txt>
          If your device does not know its position, we use the rough position of your internet
          connection. We do not store it.
        </Txt>
      </Part>
      <Part title="Who helps us">
        <Txt>Expo runs the website and the server. Neon keeps the database.</Txt>
        <Txt>
          Expo also sends updates to the Android app. For that the app gives it a random number, but
          not your name. The app asks GitHub if there is a new version, and tells it nothing about
          you.
        </Txt>
        <Txt>
          Groq runs the AI. It gets your answers about the trip and the words that you type, but not
          your name or your email address.
        </Txt>
        <Txt>
          Brevo sends the email when you forget your password. It gets your name and your email
          address.
        </Txt>
        <Txt>
          Links to tickets and hotels open other websites. They have their own rules about your
          data.
        </Txt>
      </Part>
      <Part title="What we do not do">
        <Txt>We show no ads, we do not follow you on other websites, and we sell no data.</Txt>
      </Part>
      <Part title="How you delete it">
        <Txt>
          Tap the yellow circle on the first page, then “Delete account”. That deletes your account,
          your saved trips and the votes that you started. A vote that you gave in a group of
          someone else stays there until the 60 days are over.
        </Txt>
      </Part>
      <Part title="Questions">
        <Txt>Ask us on GitHub. Everyone can read it there, so do not write anything private.</Txt>
        <TextLink href={CONTACT}>Ask a question on GitHub</TextLink>
      </Part>
      <Txt size="small" tone="soft">
        Last changed on 28 December 2026
      </Txt>
    </TextPage>
  );
}
