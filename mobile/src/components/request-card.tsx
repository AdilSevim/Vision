import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import { t } from '@/i18n';
import { answerRequest, type ProductRequest, type RequestAnswer } from '@/lib/business';
import { colors, radius, space, touch, type } from '@/theme';

const answers: RequestAnswer[] = ['yes', 'not_now', 'dont_sell'];

/** Spec §10: the merchant answers a real customer with one tap. Three equal answers, no form. */
export function RequestCard({ r, onAnswered }: { r: ProductRequest; onAnswered: (id: string) => void }) {
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const answer = async (a: RequestAnswer) => {
    setSending(true);
    setFailed(false);
    const ok = await answerRequest(r.request_id, a);
    setSending(false);
    if (!ok) return setFailed(true);
    onAnswered(r.request_id);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.product}>{r.product_name ?? r.query_text}</Text>
      <Text style={styles.ask}>{t.requests.ask}</Text>
      {sending ? (
        <ActivityIndicator color={colors.text} style={styles.spinner} />
      ) : (
        <View style={styles.answers}>
          {answers.map((a) => (
            <PressableScale
              key={a}
              accessibilityRole="button"
              onPress={() => answer(a)}
              containerStyle={styles.flex1}
              style={styles.answer}>
              <Text style={styles.answerText} numberOfLines={1} adjustsFontSizeToFit>
                {t.requests.answers[a]}
              </Text>
            </PressableScale>
          ))}
        </View>
      )}
      {failed ? <Text style={styles.error}>{t.auth.errors.generic}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: space.lg, gap: 2, borderTopWidth: 1, borderTopColor: colors.border },
  product: { ...type.bodyStrong, fontSize: 18, lineHeight: 24, color: colors.text },
  ask: { ...type.small, color: colors.textMuted, marginBottom: space.md },
  spinner: { minHeight: touch },
  answers: { flexDirection: 'row', gap: space.sm },
  flex1: { flex: 1 },
  answer: {
    minHeight: touch,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerText: { ...type.label, color: colors.text },
  error: { ...type.small, color: colors.danger, marginTop: space.xs },
});
