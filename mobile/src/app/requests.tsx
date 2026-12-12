import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/pressable-scale';
import { Button, Notice } from '@/components/ui';
import { t } from '@/i18n';
import { answerRequest, getMyRequests, type Loaded, type ProductRequest, type RequestAnswer } from '@/lib/business';
import { colors, radius, space, type } from '@/theme';

const answers: { key: RequestAnswer; primary?: boolean }[] = [
  { key: 'yes', primary: true },
  { key: 'not_now' },
  { key: 'dont_sell' },
];

/** Spec §10: the merchant answers a real customer, not a data-entry form. One tap. */
export default function Requests() {
  const [state, setState] = useState<Loaded<ProductRequest[]> | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const load = useCallback(async () => setState(await getMyRequests()), []);

  useEffect(() => {
    let active = true;
    getMyRequests().then((res) => active && setState(res));
    return () => {
      active = false;
    };
  }, []);

  const answer = async (id: string, a: RequestAnswer) => {
    setSending(id);
    setFailed(null);
    const ok = await answerRequest(id, a);
    setSending(null);
    if (!ok) return setFailed(id);
    setState((s) => (s?.kind === 'ok' ? { kind: 'ok', data: s.data.filter((r) => r.request_id !== id) } : s));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.aqua}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }>
        <Text style={styles.title}>{t.requests.title}</Text>

        {!state ? (
          <ActivityIndicator color={colors.aqua} />
        ) : state.kind === 'pending' ? (
          <Notice>{t.requests.backendPending}</Notice>
        ) : state.kind === 'error' ? (
          <Notice tone="error">{t.auth.errors.generic}</Notice>
        ) : state.data.length === 0 ? (
          <Notice>{t.requests.empty}</Notice>
        ) : (
          state.data.map((r) => (
            <View key={r.request_id} style={styles.card}>
              <Text style={styles.lead}>{t.requests.lead}</Text>
              <Text style={styles.product}>{r.product_name ?? r.query_text}</Text>
              <Text style={styles.ask}>{t.requests.ask}</Text>
              {sending === r.request_id ? (
                <ActivityIndicator color={colors.aqua} />
              ) : (
                <View style={styles.answers}>
                  {answers.map((a) => (
                    <PressableScale
                      key={a.key}
                      accessibilityRole="button"
                      onPress={() => answer(r.request_id, a.key)}
                      style={[styles.answer, a.primary && styles.answerPrimary]}>
                      <Text style={[styles.answerText, a.primary && { color: colors.onAqua }]}>
                        {t.requests.answers[a.key]}
                      </Text>
                    </PressableScale>
                  ))}
                </View>
              )}
              {failed === r.request_id ? <Text style={styles.error}>{t.auth.errors.generic}</Text> : null}
            </View>
          ))
        )}

        <Button label={t.account.close} variant="ghost" onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: space.xl, gap: space.lg, width: '100%', maxWidth: 520, alignSelf: 'center' },
  title: { ...type.display, color: colors.text },
  card: {
    padding: space.xl,
    gap: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lead: { ...type.label, color: colors.textMuted },
  product: { ...type.title, fontSize: 26, lineHeight: 32, color: colors.text },
  ask: { ...type.body, color: colors.textMuted, marginBottom: space.sm },
  answers: { gap: space.sm },
  answer: {
    minHeight: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  answerPrimary: { backgroundColor: colors.aqua },
  answerText: { ...type.bigAction, fontSize: 18, color: colors.text },
  error: { ...type.small, color: colors.danger },
});
