import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon';
import { RequestCard } from '@/components/request-card';
import { Notice } from '@/components/ui';
import { t } from '@/i18n';
import { getMyRequests, type Loaded, type ProductRequest } from '@/lib/business';
import { colors, space, type } from '@/theme';

/** Spec §10: the merchant answers a real customer, not a data-entry form. One tap. */
export default function Requests() {
  const [state, setState] = useState<Loaded<ProductRequest[]> | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => setState(await getMyRequests()), []);

  useEffect(() => {
    let active = true;
    getMyRequests().then((res) => active && setState(res));
    return () => {
      active = false;
    };
  }, []);

  const remove = (id: string) =>
    setState((s) => (s?.kind === 'ok' ? { kind: 'ok', data: s.data.filter((r) => r.request_id !== id) } : s));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.text}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {t.requests.title}
          </Text>
          <IconButton
            icon="close"
            label={t.common.close}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/business'))}
          />
        </View>
        <Text style={styles.lead}>{t.requests.lead}</Text>

        {!state ? (
          <ActivityIndicator color={colors.text} />
        ) : state.kind === 'pending' ? (
          <Notice>{t.requests.backendPending}</Notice>
        ) : state.kind === 'error' ? (
          <Notice tone="error">{t.auth.errors.generic}</Notice>
        ) : state.data.length === 0 ? (
          <Notice>{t.requests.empty}</Notice>
        ) : (
          <View>
            {state.data.map((r) => (
              <RequestCard key={r.request_id} r={r} onAnswered={remove} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: space.xl, gap: space.lg, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.display, color: colors.text },
  lead: { ...type.body, color: colors.textMuted },
});
