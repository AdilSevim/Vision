import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import { t } from '@/i18n';
import { dismissPrompt, submitFeedback, type FeedbackPrompt, type FeedbackReason } from '@/lib/visits';
import { colors, fonts, radius, space, type } from '@/theme';

const reasons = Object.keys(t.feedback.reasons) as FeedbackReason[];

/** "Buldun mu?" 1 / 0. The answer feeds Vision Adaptive and reorders the next search. */
export function FeedbackCard({ prompt, onDone }: { prompt: FeedbackPrompt; onDone: () => void }) {
  const [step, setStep] = useState<'ask' | 'why' | 'thanks'>('ask');
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = async (found: 0 | 1, why: FeedbackReason | null) => {
    setBusy(true);
    setFailed(false);
    const ok = await submitFeedback(prompt.search_result_id, found, why);
    setBusy(false);
    if (!ok) return setFailed(true);
    setStep('thanks');
    setTimeout(onDone, 1400);
  };

  if (step === 'thanks') {
    return (
      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={styles.question}>{t.feedback.thanks}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.context} numberOfLines={1}>
        {prompt.product_name} · {prompt.business_name}
      </Text>
      <Text style={styles.question}>{step === 'ask' ? t.feedback.question : t.feedback.why}</Text>

      {busy ? (
        <ActivityIndicator color={colors.aqua} />
      ) : step === 'ask' ? (
        <View style={styles.row}>
          <PressableScale containerStyle={styles.flex} style={[styles.answer, styles.yes]} onPress={() => send(1, null)}>
            <Text style={[styles.answerText, { color: colors.onAqua }]}>{t.feedback.yes}</Text>
          </PressableScale>
          <PressableScale containerStyle={styles.flex} style={styles.answer} onPress={() => setStep('why')}>
            <Text style={styles.answerText}>{t.feedback.no}</Text>
          </PressableScale>
        </View>
      ) : (
        <>
          <View style={styles.chips}>
            {reasons.map((r) => (
              <Pressable
                key={r}
                accessibilityRole="radio"
                accessibilityState={{ selected: reason === r }}
                onPress={() => setReason(reason === r ? null : r)}
                style={[styles.chip, reason === r && styles.chipOn]}>
                <Text style={[styles.chipText, reason === r && styles.chipTextOn]}>{t.feedback.reasons[r]}</Text>
              </Pressable>
            ))}
          </View>
          <PressableScale style={[styles.answer, styles.yes]} onPress={() => send(0, reason)}>
            <Text style={[styles.answerText, { color: colors.onAqua }]}>{t.feedback.send}</Text>
          </PressableScale>
        </>
      )}

      {failed ? <Text style={styles.error}>{t.auth.errors.generic}</Text> : null}

      {step === 'ask' && !busy ? (
        <Pressable
          onPress={async () => {
            await dismissPrompt(prompt.search_result_id);
            onDone();
          }}
          hitSlop={8}
          style={styles.skip}>
          <Text style={styles.skipText}>{t.feedback.skip}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    padding: space.lg,
    gap: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.aqua,
  },
  context: { ...type.small, color: colors.textMuted },
  question: { ...type.title, color: colors.text },
  row: { flexDirection: 'row', gap: space.md },
  answer: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  yes: { backgroundColor: colors.aqua, borderColor: colors.aqua },
  answerText: { fontFamily: fonts.semi, fontSize: 16, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { borderColor: colors.aqua, backgroundColor: colors.surface },
  chipText: { ...type.label, color: colors.textMuted },
  chipTextOn: { color: colors.aqua },
  error: { ...type.small, color: colors.danger },
  skip: { alignSelf: 'center' },
  skipText: { ...type.label, color: colors.textMuted },
});
