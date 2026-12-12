import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Icon, IconButton } from '@/components/icon';
import { Button, Notice, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { getAskedRequests, type AskedOutcome, type AskedRequest } from '@/lib/adoption';
import { callBusiness, openDirections } from '@/lib/visits';
import { colors, radius, space, type } from '@/theme';

/** "Sorduklarım": closes the demand loop for the customer. The shop's one-tap answer lands here. */
export default function Asked() {
  const [outcome, setOutcome] = useState<AskedOutcome | null>(null);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      getAskedRequests().then((o) => live && setOutcome(o));
      return () => {
        live = false;
      };
    }, []),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t.asked.title}
        </Text>
        <IconButton icon="close" label={t.common.close} onPress={() => (router.canGoBack() ? router.back() : router.replace('/search'))} />
      </View>
      {!outcome ? (
        <ActivityIndicator color={colors.text} style={{ marginTop: space.xl }} />
      ) : outcome.kind === 'pending' ? (
        <Notice>{t.common.soon}</Notice>
      ) : outcome.kind === 'error' ? (
        <View style={{ gap: space.md }}>
          <Notice tone="error">{t.auth.errors.generic}</Notice>
          <Button label={t.common.retry} variant="secondary" onPress={() => getAskedRequests().then(setOutcome)} />
        </View>
      ) : outcome.items.length === 0 ? (
        <Text style={styles.empty}>{t.asked.empty}</Text>
      ) : (
        <View>
          {outcome.items.map((r) => (
            <AskedRow key={r.request_id} r={r} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function AskedRow({ r }: { r: AskedRequest }) {
  const yes = r.status === 'yes';
  const negative = r.status === 'not_now' || r.status === 'dont_sell';
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <View style={styles.flex1}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {r.product_name ?? r.query_text}
          </Text>
          <Text style={styles.small} numberOfLines={1}>
            {r.business_name}
            {r.is_synthetic ? ` · ${t.customer.demo}` : ''}
          </Text>
        </View>
        <View style={[styles.status, yes && styles.statusYes, negative && styles.statusNo]}>
          {yes ? <Icon name="check" size={13} color={colors.success} /> : null}
          <Text style={[styles.statusText, yes && { color: colors.success }, negative && { color: colors.danger }]}>
            {t.asked.status[r.status] ?? r.status}
          </Text>
        </View>
      </View>
      {yes && !r.is_synthetic ? (
        <View style={styles.actions}>
          {r.business_lat != null && r.business_lng != null ? (
            <Button
              label={t.customer.directions}
              style={styles.flex1}
              onPress={() => openDirections(null, r.business_lat!, r.business_lng!, r.business_name)}
            />
          ) : null}
          {r.business_phone ? (
            <Button
              label={t.customer.call}
              variant="secondary"
              style={styles.flex1}
              onPress={() => callBusiness(null, r.business_phone!)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.display, color: colors.text },
  empty: { ...type.body, color: colors.textMuted, marginTop: space.md },
  row: { paddingVertical: space.lg, gap: space.md, borderTopWidth: 1, borderTopColor: colors.border },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex1: { flex: 1 },
  rowTitle: { ...type.bodyStrong, color: colors.text },
  small: { ...type.small, color: colors.textMuted },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm - 2,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  statusYes: { backgroundColor: colors.successFill, borderColor: colors.successFill },
  statusNo: { borderColor: colors.danger },
  statusText: { ...type.label, fontSize: 12, lineHeight: 16, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: space.sm },
});
