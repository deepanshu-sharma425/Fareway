import { useState } from 'react';
import type { Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { t } from '@/i18n';

import { Arrow } from './Arrow';
import { useLook } from './Look';
import { Tap } from './Tap';
import { TravelLine } from './TravelLine';
import { textStyle, Txt } from './Txt';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  /** Hides the text and adds a Show button. */
  secret?: boolean;
  /** Shows an arrow next to the text, where the keyboard can't cover it. */
  onSend?: () => void;
  ref?: Ref<TextInputInstance>;
}

export function Field({ label, error, secret = false, onSend, ref, ...input }: Props) {
  const look = useLook();
  const [isFocused, setIsFocused] = useState(false);
  const [isShown, setIsShown] = useState(false);

  return (
    <View>
      <Txt size="small" tone={isFocused ? 'accent' : 'soft'}>
        {label}
      </Txt>
      <View style={styles.row}>
        <TextInput
          ref={ref}
          accessibilityLabel={t(label)}
          accessibilityHint={error && t(error)}
          selectionColor={look.accent}
          placeholderTextColor={look.soft}
          secureTextEntry={secret && !isShown}
          onSubmitEditing={onSend}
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
            disabled={!input.value}
            accessibilityLabel="Next"
            style={styles.send}
          >
            <Arrow to="right" tint={input.value ? look.accent : look.soft} />
          </Tap>
        )}
      </View>
      <TravelLine active={isFocused} />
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
  row: { flexDirection: 'row', alignItems: 'center' },
  input: {
    // A set line height moves the text off centre inside inputs on iOS.
    lineHeight: undefined,
    fontSize: 20,
    flex: 1,
    height: 50,
    padding: 0,
    // Web only: the line below already shows the focus. Browsers draw the "auto" style at any width.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  show: { height: 48, paddingLeft: 16, justifyContent: 'center' },
  send: { width: 48, height: 48, alignItems: 'flex-end', justifyContent: 'center' },
  error: { marginTop: 8 },
});
