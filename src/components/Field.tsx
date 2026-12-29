import { useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { t } from '@/i18n';
import { radius } from '@/theme';

import { Arrow } from './Arrow';
import { useLook } from './Look';
import { Tap } from './Tap';
import { TravelLine } from './TravelLine';
import { textStyle, Txt } from './Txt';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  /** In front of the text. */
  icon?: ReactNode;
  /** Hides the text and adds a Show button. */
  secret?: boolean;
  /** Shows an arrow next to the text, where the keyboard can't cover it. */
  onSend?: () => void;
  /** What the arrow does, for screen readers. */
  sendLabel?: string;
  /** Something loads after the person sent the text. */
  busy?: boolean;
  ref?: Ref<TextInputInstance>;
}

export function Field(props: Props) {
  const { label, error, icon, secret = false, onSend, sendLabel, busy = false, ...input } = props;
  const look = useLook();
  const [isFocused, setIsFocused] = useState(false);
  const [isShown, setIsShown] = useState(false);
  const canSend = Boolean(input.value?.trim()) && !busy;

  return (
    <View>
      <Txt size="small" weight="semibold" tone={isFocused ? 'accent' : 'soft'} style={styles.label}>
        {label}
      </Txt>
      <View
        style={[
          styles.box,
          {
            backgroundColor: look.surface,
            borderColor: error ? look.red : isFocused ? look.accent : look.surface,
          },
        ]}
      >
        {icon}
        <TextInput
          accessibilityLabel={t(label)}
          accessibilityHint={error && t(error)}
          selectionColor={look.accent}
          placeholderTextColor={look.soft}
          secureTextEntry={secret && !isShown}
          onSubmitEditing={onSend}
          editable={!busy}
          {...input}
          placeholder={input.placeholder && t(input.placeholder)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[textStyle(look), styles.input]}
        />
        {secret && (
          <Tap
            onPress={() => setIsShown(!isShown)}
            accessibilityLabel={isShown ? 'Hide password' : 'Show password'}
            style={styles.show}
          >
            <Txt size="small" weight="semibold" tone="soft">
              {isShown ? 'Hide' : 'Show'}
            </Txt>
          </Tap>
        )}
        {onSend && (
          <Tap
            onPress={onSend}
            disabled={!canSend}
            accessibilityLabel={sendLabel ?? 'Next'}
            hitSlop={6}
            style={[styles.send, { backgroundColor: canSend ? look.button : look.chosen }]}
          >
            <Arrow to="right" tint={canSend ? look.onButton : look.soft} />
          </Tap>
        )}
      </View>
      {busy && (
        <View style={styles.busy}>
          <TravelLine active={false} busy />
        </View>
      )}
      {/* An empty text would be drawn outside a <Text>, and that is an error. */}
      {Boolean(error) && (
        <Animated.View entering={FadeIn.duration(200)} accessibilityLiveRegion="polite">
          <Txt size="small" tone="red" style={styles.error}>
            {error}
          </Txt>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  box: {
    height: 56,
    paddingLeft: 16,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: radius.control,
  },
  input: {
    // A set line height moves the text off centre inside inputs on iOS.
    lineHeight: undefined,
    fontSize: 18,
    flex: 1,
    height: 50,
    padding: 0,
    // Web only: the box already shows the focus. Browsers draw the "auto" style at any width.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  show: { height: 48, paddingHorizontal: 8, justifyContent: 'center' },
  send: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  busy: { marginTop: 12 },
  error: { marginTop: 8 },
});
