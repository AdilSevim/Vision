import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon, IconButton } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Notice, Screen } from '@/components/ui';
import { VisionIdentityMark } from '@/components/vision-identity';
import { t } from '@/i18n';
import { searchLocalProducts, type SearchOutcome, type SearchResult } from '@/lib/search';
import { availabilityStyle, colors, fonts, radius, space, type } from '@/theme';

const examples = t.customer.examples;

export default function Search() {
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);

  // Placeholder cycles through real example searches: teaches without extra text.
  useEffect(() => {
    if (focused || query) return;
    const id = setInterval(() => setExampleIndex((i) => (i + 1) % examples.length), 2400);
    return () => clearInterval(id);
  }, [focused, query]);

  const run = async (text = query) => {
    if (!text.trim() || busy) return;
    setQuery(text);
    setHint(null);
    setBusy(true);
    setOutcome(await searchLocalProducts(text));
    setBusy(false);
  };

  const soon = () => setHint(t.customer.comingSoon);

  return (
    <Screen>
      <View style={styles.header}>
        <VisionIdentityMark size={36} />
        <IconButton icon="user" label="Hesap" onPress={() => router.push('/account')} />
      </View>

      <Text style={styles.title}>{t.customer.searchTitle}</Text>

      <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
        <Icon name="search" size={22} color={focused ? colors.aqua : colors.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={examples[exampleIndex]}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.aqua}
          returnKeyType="search"
          onSubmitEditing={() => run()}
          style={styles.searchInput}
          accessibilityLabel={t.customer.searchTitle}
        />
        {query.trim() ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t.customer.search}
            onPress={() => run()}
            style={styles.searchGo}>
            <Icon name="arrow" color={colors.onAqua} />
          </PressableScale>
        ) : null}
      </View>

      <View style={styles.modes}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t.customer.camera}
          onPress={soon}
          containerStyle={styles.flex1}
          style={styles.cameraCard}>
          <View style={styles.cameraIcon}>
            <Icon name="camera" size={26} color={colors.aqua} />
          </View>
          <View>
            <Text style={styles.cameraLabel}>{t.customer.camera}</Text>
            <Text style={styles.cameraSub}>{t.customer.cameraSub}</Text>
          </View>
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t.customer.voice}
          onPress={soon}
          style={styles.voiceCard}>
          <Icon name="mic" size={28} color={colors.aqua} />
          <Text style={styles.voiceLabel}>{t.customer.voice}</Text>
        </PressableScale>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}

      {busy ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.aqua} />
          <Text style={styles.muted}>{t.customer.searching}</Text>
        </View>
      ) : outcome ? (
        <Results outcome={outcome} onRetry={() => run()} />
      ) : (
        <View style={styles.chips}>
          {examples.map((ex) => (
            <Pressable key={ex} onPress={() => run(ex)} style={styles.chip} accessibilityRole="button">
              <Text style={styles.chipText}>{ex}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

function Results({ outcome, onRetry }: { outcome: SearchOutcome; onRetry: () => void }) {
  if (outcome.kind === 'backend_pending') return <Notice>{t.customer.backendPending}</Notice>;
  if (outcome.kind === 'error')
    return (
      <Pressable onPress={onRetry} accessibilityRole="button">
        <Notice tone="error">{t.auth.errors.generic}</Notice>
      </Pressable>
    );
  if (outcome.results.length === 0) return <Notice>{t.customer.noResults}</Notice>;
  return (
    <View style={{ gap: space.md }}>
      {outcome.results.map((r) => (
        <ResultCard key={`${r.business_id}-${r.product_id ?? r.product_name}`} r={r} />
      ))}
    </View>
  );
}

function ResultCard({ r }: { r: SearchResult }) {
  const status = availabilityStyle[r.availability_status] ?? availabilityStyle.ai_likely;
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {r.business_name}
        </Text>
        {r.distance_m != null ? <Text style={styles.muted}>{t.customer.away(r.distance_m)}</Text> : null}
      </View>
      <Text style={styles.cardProduct} numberOfLines={2}>
        {r.product_name}
        {r.price != null ? `  ·  ${r.price} ${r.currency ?? '₺'}` : ''}
      </Text>
      <View style={styles.cardMeta}>
        <View
          style={[
            styles.badge,
            { borderColor: status.color },
            status.solid && { backgroundColor: status.color },
            r.availability_status === 'ai_likely' && styles.badgeDashed,
          ]}>
          <Text style={[styles.badgeText, { color: status.solid ? colors.onAqua : status.color }]}>
            {t.availability[r.availability_status] ?? t.availability.ai_likely}
          </Text>
        </View>
        {r.availability_status === 'ai_likely' ? (
          <Text style={styles.small}>{t.customer.notVerified}</Text>
        ) : r.last_verified_at ? (
          <Text style={styles.small}>{t.customer.checkedAt(r.last_verified_at)}</Text>
        ) : null}
      </View>
      {r.reason ? <Text style={styles.small}>{r.reason}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.display, color: colors.text, marginTop: space.lg },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingLeft: space.lg,
    paddingRight: space.sm,
  },
  searchBoxFocused: { borderColor: colors.aqua },
  searchInput: { flex: 1, minHeight: 56, color: colors.text, ...type.body, fontSize: 17 },
  searchGo: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.aqua,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modes: { flexDirection: 'row', gap: space.md },
  flex1: { flex: 1 },
  cameraCard: {
    minHeight: 132,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.aqua,
    justifyContent: 'space-between',
  },
  cameraIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLabel: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: colors.onAqua },
  cameraSub: { ...type.small, color: colors.onAqua, opacity: 0.7 },
  voiceCard: {
    width: 104,
    minHeight: 132,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  voiceLabel: { ...type.label, color: colors.text },
  hint: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  chip: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { ...type.label, color: colors.textMuted },
  state: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
  muted: { ...type.label, color: colors.textMuted },
  small: { ...type.small, color: colors.textMuted },
  card: {
    padding: space.lg,
    gap: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  cardTitle: { ...type.bodyStrong, color: colors.text, flex: 1 },
  cardProduct: { ...type.body, color: colors.textMuted },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },
  badge: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 3 },
  badgeDashed: { borderStyle: 'dashed' },
  badgeText: { ...type.label, fontSize: 12 },
});
