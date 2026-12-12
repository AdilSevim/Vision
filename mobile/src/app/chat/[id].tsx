import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, IconButton } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Notice } from '@/components/ui';
import { t } from '@/i18n';
import { getMessages, sendMessage, shortTime, type Loaded, type Message } from '@/lib/messages';
import { colors, radius, space, touch, type } from '@/theme';

const POLL_MS = 4000;

/** One thread. Shop (or customer) name on top, messages, input at the bottom. Polls; no Realtime needed. */
export default function Chat() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const [state, setState] = useState<Loaded<Message[]> | null>(null);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!id) return;
    let live = true;
    const load = () => getMessages(id).then((s) => live && setState(s));
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [id]);

  const send = async () => {
    const text = body.trim();
    if (!text || !id || sending) return;
    setSending(true);
    setNotice(null);
    const res = await sendMessage(id, text);
    setSending(false);
    if (res !== 'ok') return setNotice(res === 'limit' ? t.messages.limit : t.auth.errors.generic);
    setBody('');
    setState(await getMessages(id));
  };

  const messages = state?.kind === 'ok' ? state.data : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon="close" label={t.common.close} onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))} />
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title ?? t.messages.title}
          </Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
          {!state ? (
            <ActivityIndicator color={colors.text} />
          ) : state.kind !== 'ok' ? (
            <Notice tone={state.kind === 'error' ? 'error' : 'info'}>
              {state.kind === 'error' ? t.auth.errors.generic : t.common.soon}
            </Notice>
          ) : messages.length === 0 ? (
            <Text style={styles.empty}>{t.messages.start}</Text>
          ) : (
            messages.map((m) => (
              <View key={m.message_id} style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
                <Text style={[styles.body, m.mine && { color: colors.onPrimary }]}>{m.body}</Text>
                <Text style={[styles.time, m.mine && { color: colors.onPrimary, opacity: 0.7 }]}>{shortTime(m.created_at)}</Text>
              </View>
            ))
          )}
        </ScrollView>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <View style={styles.composer}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={t.messages.placeholder}
            placeholderTextColor={colors.textFaint}
            selectionColor={colors.accent}
            multiline
            maxLength={1000}
            style={styles.input}
            accessibilityLabel={t.messages.placeholder}
          />
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t.messages.send}
            accessibilityState={{ disabled: !body.trim(), busy: sending }}
            onPress={send}
            style={[styles.send, !body.trim() && { opacity: 0.4 }]}>
            {sending ? <ActivityIndicator color={colors.onPrimary} /> : <Icon name="arrow" size={22} color={colors.onPrimary} />}
          </PressableScale>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { ...type.bodyStrong, fontSize: 18, color: colors.text, flex: 1, textAlign: 'center' },
  list: { padding: space.lg, gap: space.sm, width: '100%', maxWidth: 560, alignSelf: 'center', flexGrow: 1 },
  empty: { ...type.body, color: colors.textMuted, textAlign: 'center', marginTop: space.xl },
  bubble: { maxWidth: '82%', paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
  body: { ...type.body, color: colors.text },
  time: { ...type.small, fontSize: 11, color: colors.textMuted, alignSelf: 'flex-end' },
  notice: { ...type.small, color: colors.danger, textAlign: 'center', paddingBottom: space.xs },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    padding: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  input: {
    flex: 1,
    minHeight: touch,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    color: colors.text,
    ...type.body,
  },
  send: {
    width: touch,
    height: touch,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
