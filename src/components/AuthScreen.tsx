import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { network } from '@/data/network';
import { searchTrip } from '@/engine/searchTrip';
import { checkSignIn, checkSignUp } from '@/lib/account';
import type { AccountForm, FormErrors, GoogleProblem } from '@/lib/account';
import { api, ApiError } from '@/lib/api';
import { stopsOf } from '@/lib/trip';
import { useSession } from '@/session/SessionProvider';
import { ease } from '@/theme';

import { Button } from './Button';
import { Field } from './Field';
import { GoogleButton } from './GoogleButton';
import { MapLayout } from './MapLayout';
import { textStyle, Txt } from './Txt';

const SHOWN_TRIPS = [
  ['delhi', 'leh'],
  ['jaipur', 'varanasi'],
  ['chandigarh', 'jaisalmer'],
  ['delhi', 'srinagar'],
  ['jaipur', 'mussoorie'],
] as const;

/** Real routes from the engine, one after the other. */
function useShownStops() {
  const [index, setIndex] = useState(0);
  const isStill = useReducedMotion();
  useEffect(() => {
    if (isStill) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % SHOWN_TRIPS.length), 4200);
    return () => clearInterval(timer);
  }, [isStill]);

  return useMemo(() => {
    const [from, to] = SHOWN_TRIPS[index];
    const routes = searchTrip(network, { from, to, month: 7, travellers: 2 }).top.price;
    const longest = [...routes].sort((a, b) => b.legs.length - a.legs.length)[0];
    return stopsOf(longest?.legs ?? []);
  }, [index]);
}

const TEXTS = {
  'sign-in': {
    title: 'Sign in',
    button: 'Sign in',
    question: 'New here?',
    other: 'Create an account',
    otherPath: '/sign-up',
  },
  'sign-up': {
    title: 'Create your account',
    button: 'Create account',
    question: 'Have an account?',
    other: 'Sign in',
    otherPath: '/sign-in',
  },
} as const;

/** Why Google sent someone back without an account. The address only holds the short name. */
const GOOGLE_PROBLEMS: Record<GoogleProblem, string> = {
  cancelled: 'You closed Google before you were done.',
  password: 'This email already has an account. Sign in with your password.',
  failed: 'Google sign-in did not work. Try again.',
};

/** Shows the Google button when the server is ready for it. In development it always shows. */
function useHasGoogle() {
  const [isReady, setIsReady] = useState(__DEV__);
  useEffect(() => {
    api<{ ready: boolean }>('/api/auth/google').then(
      ({ ready }) => setIsReady(ready || __DEV__),
      () => {
        // Without a connection the email form explains the problem.
      },
    );
  }, []);
  return isReady;
}

export function AuthScreen({ mode }: { mode: keyof typeof TEXTS }) {
  const texts = TEXTS[mode];
  const isSignUp = mode === 'sign-up';
  const { signIn, signUp, startGoogle } = useSession();
  const params = useLocalSearchParams<{ google?: string }>();
  const stops = useShownStops();
  const hasGoogle = useHasGoogle();

  const [form, setForm] = useState<AccountForm>({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const email = useRef<TextInputInstance>(null);
  const password = useRef<TextInputInstance>(null);

  const googleProblem = (Object.keys(GOOGLE_PROBLEMS) as GoogleProblem[]).find(
    (problem) => problem === params.google,
  );
  const shownMessage = message || (googleProblem ? GOOGLE_PROBLEMS[googleProblem] : '');

  function clearMessage() {
    setMessage('');
    if (params.google) router.setParams({ google: undefined });
  }

  const edit = (key: keyof AccountForm) => (text: string) => {
    setForm((old) => ({ ...old, [key]: text }));
    setErrors((old) => ({ ...old, [key]: undefined }));
    clearMessage();
  };

  async function openGoogle() {
    if (busy) return;
    setBusy('google');
    setErrors({});
    clearMessage();
    try {
      await startGoogle();
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : GOOGLE_PROBLEMS.failed);
    } finally {
      setBusy(null);
    }
  }

  async function submit() {
    if (busy) return;
    const found = isSignUp ? checkSignUp(form) : checkSignIn(form);
    setErrors(found);
    clearMessage();
    if (Object.keys(found).length > 0) return;

    setBusy('email');
    try {
      // The guard in the root layout opens the app as soon as there is a session.
      await (isSignUp ? signUp(form) : signIn(form));
    } catch (error) {
      const known = error instanceof ApiError ? error : null;
      const hasFieldErrors = Object.keys(known?.errors ?? {}).length > 0;
      setErrors(known?.errors ?? {});
      setMessage(hasFieldErrors ? '' : (known?.message ?? 'Something went wrong. Try again.'));
      setBusy(null);
    }
  }

  return (
    <MapLayout
      stops={stops}
      mapShare={isSignUp ? 0.2 : 0.3}
      header={
        <Txt weight="semibold" style={styles.brand}>
          Raasta
        </Txt>
      }
    >
      <Animated.View entering={FadeInDown.duration(500).easing(ease)} style={styles.form}>
        <Txt accessibilityRole="header" size="display" weight="medium">
          {texts.title}
        </Txt>
        <View style={styles.fields}>
          {isSignUp && (
            <Field
              label="Name"
              value={form.name}
              onChangeText={edit('name')}
              error={errors.name}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => email.current?.focus()}
            />
          )}
          <Field
            ref={email}
            label="Email"
            value={form.email}
            onChangeText={edit('email')}
            error={errors.email}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => password.current?.focus()}
          />
          <Field
            ref={password}
            label={isSignUp ? 'Password, 8 characters or more' : 'Password'}
            secret
            value={form.password}
            onChangeText={edit('password')}
            error={errors.password}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </View>
        {shownMessage !== '' && (
          <Animated.View entering={FadeIn.duration(200)} accessibilityLiveRegion="polite">
            <Txt tone="red">{shownMessage}</Txt>
          </Animated.View>
        )}
        <View style={styles.buttons}>
          <Button label={texts.button} onPress={submit} busy={busy === 'email'} />
          {hasGoogle && <GoogleButton onPress={openGoogle} busy={busy === 'google'} />}
        </View>
        <View style={styles.other}>
          <Txt tone="soft">{texts.question}</Txt>
          <Link
            replace
            href={texts.otherPath}
            style={[textStyle({ weight: 'medium', tone: 'green' }), styles.link]}
          >
            {texts.other}
          </Link>
        </View>
      </Animated.View>
    </MapLayout>
  );
}

const styles = StyleSheet.create({
  brand: { fontSize: 18, lineHeight: 48 },
  form: { gap: 24 },
  fields: { gap: 20 },
  buttons: { gap: 12 },
  other: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { paddingVertical: 12 },
});
