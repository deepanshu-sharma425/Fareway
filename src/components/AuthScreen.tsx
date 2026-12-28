import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { checkSignIn, checkSignUp } from '@/lib/account';
import type { AccountForm, FormErrors, GoogleProblem } from '@/lib/account';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/session/SessionProvider';
import { COLUMN, ease, GUTTER, WIDE } from '@/theme';

import { Button } from './Button';
import { Field } from './Field';
import { GoogleButton } from './GoogleButton';
import { LanguageSwitch } from './LanguageSwitch';
import { SignPage } from './Page';
import { Road } from './Road';
import { TextLink } from './TextLink';
import { tight, Txt } from './Txt';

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

/**
 * Google and emails need keys, and a copy of this app can be without them. Both show at once and go
 * away only when the server says no, so nothing moves under a finger while the answer is on its way.
 */
function useIsReady(path: string) {
  const [isReady, setIsReady] = useState(true);
  useEffect(() => {
    api<{ ready: boolean }>(path).then(
      ({ ready }) => setIsReady(ready || __DEV__),
      () => {
        // Without a connection a tap explains the problem.
      },
    );
  }, [path]);
  return isReady;
}

export function AuthScreen({ mode }: { mode: keyof typeof TEXTS }) {
  const texts = TEXTS[mode];
  const isSignUp = mode === 'sign-up';
  const { signIn, signUp, startGoogle } = useSession();
  const params = useLocalSearchParams<{ google?: string }>();
  const hasGoogle = useIsReady('/api/auth/google');
  const canReset = useIsReady('/api/auth/forgot');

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
    <SignPage bar={<LanguageSwitch />}>
      <Welcome />
      <Animated.View
        entering={FadeInDown.duration(500).delay(120).easing(ease)}
        style={styles.form}
      >
        <Txt accessibilityRole="header" size="display" weight="bold">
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
          {!isSignUp && canReset && (
            <TextLink href="/forgot" style={styles.forgot}>
              Forgot password?
            </TextLink>
          )}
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
          <TextLink replace href={texts.otherPath}>
            {texts.other}
          </TextLink>
        </View>
        <View style={styles.pages}>
          <TextLink href="/about">What Fareway does</TextLink>
          <TextLink href="/privacy">Privacy</TextLink>
        </View>
      </Animated.View>
    </SignPage>
  );
}

/** The name of the app and a road across the whole window. */
function Welcome() {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE;
  return (
    <>
      <Animated.View
        entering={FadeInDown.duration(600).easing(ease)}
        style={isWide ? styles.nameWide : styles.name}
      >
        <Txt weight="bold" style={isWide ? styles.brandWide : styles.brand}>
          Fareway
        </Txt>
        <Txt size={isWide ? 'title' : 'body'} tone="soft">
          Know the way, and what it costs.
        </Txt>
      </Animated.View>
      <View style={{ width, marginLeft: (Math.min(width, COLUMN) - width) / 2 - GUTTER }}>
        <Road />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  name: { marginBottom: 20 },
  nameWide: { marginBottom: 28 },
  brand: { ...tight(56, 62), letterSpacing: -2 },
  brandWide: { ...tight(128, 132), letterSpacing: -5 },
  form: { width: '100%', maxWidth: 440, marginTop: 32, gap: 24 },
  fields: { gap: 20 },
  forgot: { marginTop: -16, marginBottom: -12 },
  buttons: { gap: 12 },
  other: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pages: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
});
