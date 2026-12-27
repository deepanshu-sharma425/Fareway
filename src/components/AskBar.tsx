import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ApiError } from '@/lib/api';
import { ASK_MAX_LENGTH, problemText } from '@/lib/ask';
import type { AskResult, AskSearch } from '@/lib/ask';
import { useSession } from '@/session/SessionProvider';
import { Arrow } from './Arrow';
import { useLook } from './Look';
import { Tap } from './Tap';
import { TravelLine } from './TravelLine';
import { textStyle, Txt } from './Txt';

/** Turns a sentence into a search with AI. The numbers still come from the route engine. */
export function AskBar(props: { onUnderstood: (search: AskSearch, text: string) => void }) {
  const { onUnderstood } = props;
  const { request } = useSession();
  const look = useLook();
  const [text, setText] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  async function submit() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setReply('');
    try {
      const result = await request<AskResult>('/api/ask', { body: { text: text.trim() } });
      if (result.kind === 'trip' || result.kind === 'budget') {
        setText('');
        onUnderstood(result, text.trim());
      } else setReply(problemText(result));
    } catch (error) {
      setReply(error instanceof ApiError ? error.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Txt size="small" tone={isFocused ? 'accent' : 'soft'}>
        Or describe your trip, and AI sets it up
      </Txt>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Describe your trip"
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          editable={!busy}
          maxLength={ASK_MAX_LENGTH}
          placeholder="3 days in the hills under ₹8,000"
          placeholderTextColor={look.soft}
          selectionColor={look.accent}
          returnKeyType="search"
          style={[textStyle(look), styles.input]}
        />
        <Tap
          onPress={submit}
          disabled={busy || !text.trim()}
          accessibilityLabel="Search"
          style={styles.send}
        >
          <Arrow to="right" tint={text.trim() ? look.accent : look.soft} />
        </Tap>
      </View>
      <TravelLine active={isFocused} busy={busy} />
      {reply !== '' && (
        <Animated.View entering={FadeIn.duration(240)} accessibilityLiveRegion="polite">
          <Txt size="small" style={styles.reply}>
            {reply}
          </Txt>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  input: {
    lineHeight: undefined,
    flex: 1,
    height: 48,
    padding: 0,
    // Web only: the line below already shows the focus. Browsers draw the "auto" style at any width.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  send: { width: 48, height: 48, alignItems: 'flex-end', justifyContent: 'center' },
  reply: { marginTop: 10 },
});
