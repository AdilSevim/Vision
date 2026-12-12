import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, IconButton } from '@/components/icon';
import { Button, Notice, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { getConversations, shortTime, type Conversation, type Loaded } from '@/lib/messages';
import { useAuth } from '@/providers/auth';
import { colors, radius, space, type } from '@/theme';

/** Mesajlar: one row per shop (customer) or per customer (merchant). Name, last message, time. */
export default function Messages() {
  const { profile } = useAuth();
  const [state, setState] = useState<Loaded<Conversation[]> | null>(null);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      const load = () => getConversations().then((s) => live && setState(s));
      load();
      const id = setInterval(load, 8000);
      return () => {
        live = false;
        clearInterval(id);
      };
    }, []),
  );

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t.messages.title}
        </Text>
        <IconButton icon="close" label={t.common.close} onPress={back} />
      </View>
      {!state ? (
        <ActivityIndicator color={colors.text} style={{ marginTop: space.xl }} />
      ) : state.kind === 'pending' ? (
        <Notice>{t.common.soon}</Notice>
      ) : state.kind === 'error' ? (
        <View style={{ gap: space.md }}>
          <Notice tone="error">{t.auth.errors.generic}</Notice>
          <Button label={t.common.retry} variant="secondary" onPress={() => getConversations().then(setState)} />
        </View>
      ) : state.data.length === 0 ? (
        <Text style={styles.empty}>{profile?.role === 'merchant' ? t.messages.emptyMerchant : t.messages.empty}</Text>
      ) : (
        <View>
          {state.data.map((c) => (
            <Pressable
              key={c.conversation_id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.conversation_id, title: c.title } })}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <View style={styles.avatar}>
                <Icon name={c.my_role === 'customer' ? 'store' : 'user'} size={22} color={colors.textMuted} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.name} numberOfLines={1}>
                  {c.title}
                </Text>
                <Text style={styles.last} numberOfLines={1}>
                  {c.last_body ? `${c.last_mine ? t.messages.you : ''}${c.last_body}` : t.messages.start}
                </Text>
              </View>
              <Text style={styles.time}>{shortTime(c.last_at)}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.display, color: colors.text },
  empty: { ...type.body, color: colors.textMuted, marginTop: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, gap: 2 },
  name: { ...type.bodyStrong, color: colors.text },
  last: { ...type.small, color: colors.textMuted },
  time: { ...type.small, color: colors.textMuted },
});
