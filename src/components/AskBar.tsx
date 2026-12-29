import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { messageOf } from '@/lib/api';
import { ASK_MAX_LENGTH, problemText } from '@/lib/ask';
import type { AskResult, AskSearch } from '@/lib/ask';
import { useSession } from '@/session/SessionProvider';

import { Field } from './Field';
import { Txt } from './Txt';

/** Turns a sentence into a search with AI. The numbers still come from the route engine. */
export function AskBar(props: { onUnderstood: (search: AskSearch, text: string) => void }) {
  const { onUnderstood } = props;
  const { request } = useSession();
  const [text, setText] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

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
      setReply(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Field
        label="Or describe your trip, and AI sets it up"
        value={text}
        onChangeText={setText}
        maxLength={ASK_MAX_LENGTH}
        placeholder="3 days in the hills under ₹8,000"
        returnKeyType="search"
        onSend={submit}
        sendLabel="Search"
        busy={busy}
      />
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

const styles = StyleSheet.create({ reply: { marginTop: 10 } });
