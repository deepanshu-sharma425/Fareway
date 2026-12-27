import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { BackButton, Question, SignPage } from '@/components/Page';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { t } from '@/i18n';
import { useLanguage } from '@/i18n/language';
import { checkNewPassword, checkSignIn, cleanCode, CODE_LENGTH } from '@/lib/account';
import type { FormErrors } from '@/lib/account';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/session/SessionProvider';
import { ease } from '@/theme';

/** First the email, then the code from it with a new password. */
export default function ForgotPassword() {
  const { resetPassword } = useSession();
  const language = useLanguage();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [errors, setErrors] = useState<FormErrors & { code?: string }>({});
  const [message, setMessage] = useState('');
  const [news, setNews] = useState('');
  const [busy, setBusy] = useState(false);
  const passwordInput = useRef<TextInputInstance>(null);

  function clear() {
    setErrors({});
    setMessage('');
    setNews('');
  }

  const edit = (change: (text: string) => void) => (text: string) => {
    change(text);
    clear();
  };

  /** Shows what went wrong. When it works, the next step is there already. */
  async function run(action: () => Promise<void>) {
    if (busy) return;
    clear();
    setBusy(true);
    try {
      await action();
    } catch (error) {
      const known = error instanceof ApiError ? error : null;
      setErrors(known?.errors ?? {});
      const hasFieldErrors = Object.keys(known?.errors ?? {}).length > 0;
      setMessage(hasFieldErrors ? '' : (known?.message ?? t('Something went wrong. Try again.')));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (isAgain: boolean) => {
    const problem = checkSignIn({ email, password: 'not asked' }).email;
    if (problem) return setErrors({ email: problem });
    return run(async () => {
      await api('/api/auth/forgot', { body: { email, language } });
      setIsSent(true);
      if (isAgain) {
        setCode('');
        setNews(t('A new code is on its way. The old one does not work any more.'));
      }
    });
  };

  const savePassword = () => {
    const found = {
      code:
        cleanCode(code).length === CODE_LENGTH
          ? undefined
          : t('Enter the {count} digits from the email', { count: CODE_LENGTH }),
      password: checkNewPassword(password),
    };
    if (found.code || found.password) return setErrors(found);
    // The guard in the root layout opens the app as soon as there is a session.
    return run(() => resetPassword({ email, code: cleanCode(code), password }));
  };

  return (
    <SignPage bar={<BackButton />}>
      <Question
        key={isSent ? 'code' : 'email'}
        title={isSent ? t('Check your email') : t('Forgot your password?')}
        note={
          isSent
            ? t('If {email} has an account, a code is there now. Look in the spam folder too.', {
                email: email.trim(),
              })
            : t('We send you a code, and you choose a new password.')
        }
      />
      <Animated.View
        key={isSent ? 'code form' : 'email form'}
        entering={FadeInDown.duration(480).delay(80).easing(ease)}
        style={styles.form}
      >
        {isSent ? (
          <>
            <Field
              label={t('Code from the email')}
              value={code}
              onChangeText={edit(setCode)}
              error={errors.code}
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              keyboardType="number-pad"
              maxLength={CODE_LENGTH + 2}
              autoFocus
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordInput.current?.focus()}
            />
            <Field
              ref={passwordInput}
              label={t('New password, 8 characters or more')}
              secret
              value={password}
              onChangeText={edit(setPassword)}
              error={errors.password}
              autoComplete="new-password"
              textContentType="newPassword"
              autoCapitalize="none"
              returnKeyType="go"
              onSubmitEditing={savePassword}
            />
          </>
        ) : (
          <Field
            label={t('Email')}
            value={email}
            onChangeText={edit(setEmail)}
            error={errors.email}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={() => sendCode(false)}
          />
        )}
        {(message || news) !== '' && (
          <Animated.View entering={FadeIn.duration(200)} accessibilityLiveRegion="polite">
            <Txt tone={message ? 'red' : 'ink'}>{message || news}</Txt>
          </Animated.View>
        )}
        <Button
          label={isSent ? t('Save and sign in') : t('Send the code')}
          onPress={isSent ? savePassword : () => sendCode(false)}
          busy={busy}
        />
        {isSent && (
          <View style={styles.other}>
            <Tap onPress={() => sendCode(true)} disabled={busy} style={styles.link}>
              <Txt weight="semibold" tone="accent">
                {t('Send a new code')}
              </Txt>
            </Tap>
            <Tap
              onPress={() => {
                clear();
                setIsSent(false);
              }}
              disabled={busy}
              style={styles.link}
            >
              <Txt weight="semibold" tone="accent">
                {t('Change the email')}
              </Txt>
            </Tap>
          </View>
        )}
        {!isSent && (
          <Tap onPress={() => router.dismissTo('/sign-in')} style={styles.link}>
            <Txt weight="semibold" tone="accent">
              {t('Back to sign in')}
            </Txt>
          </Tap>
        )}
      </Animated.View>
    </SignPage>
  );
}

const styles = StyleSheet.create({
  form: { width: '100%', maxWidth: 440, marginTop: 12, gap: 24 },
  other: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32 },
  link: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
});
