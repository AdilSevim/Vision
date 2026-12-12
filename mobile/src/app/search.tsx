import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FeedbackCard } from '@/components/feedback-card';
import { Icon, IconButton } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Notice, Screen } from '@/components/ui';
import { VisionIdentityMark } from '@/components/vision-identity';
import { t } from '@/i18n';
import { confidenceLabel, identifyProduct, pickPhoto, type IdentifiedProduct } from '@/lib/identify';
import { getCoords } from '@/lib/location';
import { searchLocalProducts, type SearchOutcome, type SearchResult } from '@/lib/search';
import { callBusiness, getFeedbackPrompts, openDirections, type FeedbackPrompt } from '@/lib/visits';
import { availabilityStyle, colors, fonts, radius, space, type } from '@/theme';

const examples = t.customer.examples;

export default function Search() {
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [prompts, setPrompts] = useState<FeedbackPrompt[]>([]);

  // Ask "Buldun mu?" when the user comes back (e.g. from the maps app).
  useEffect(() => {
    const load = () => getFeedbackPrompts().then(setPrompts);
    load();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && load());
    return () => sub.remove();
  }, []);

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
    setOutcome(await searchLocalProducts(text, await getCoords()));
    setBusy(false);
  };

  const soon = () => setHint(t.customer.comingSoon);

  // Photo search: identify the product first, then search for it (spec §4).
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [identifying, setIdentifying] = useState(false);
  const [identified, setIdentified] = useState<IdentifiedProduct | null>(null);

  const searchByPhoto = async (fromLibrary: boolean) => {
    if (busy || identifying) return;
    const photo = await pickPhoto(fromLibrary).catch(() => null);
    if (!photo) return;
    setHint(null);
    setOutcome(null);
    setIdentified(null);
    setPhotoUri(photo.uri);
    setIdentifying(true);
    const res = await identifyProduct({ mode: 'search', photo });
    setIdentifying(false);
    if (res.kind === 'pending') return setHint(t.customer.photoPending);
    if (res.kind === 'too_large') return setHint(t.customer.photoTooLarge);
    if (res.kind === 'error') return setHint(t.auth.errors.generic);
    const top = res.result.products[0];
    if (!top) return setHint(res.result.clarification ?? t.customer.photoNoMatch);
    setIdentified(top);
    if (res.result.clarification) setHint(res.result.clarification);
    run(top.name);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <VisionIdentityMark size={36} />
        <IconButton icon="user" label="Hesap" onPress={() => router.push('/account')} />
      </View>

      {prompts[0] ? (
        <FeedbackCard
          key={prompts[0].search_result_id}
          prompt={prompts[0]}
          onDone={() => setPrompts((p) => p.slice(1))}
        />
      ) : null}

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
          onPress={() => searchByPhoto(false)}
          containerStyle={styles.flex1}
          style={styles.cameraCard}>
          <View style={styles.cameraTop}>
            <View style={styles.cameraIcon}>
              <Icon name="camera" size={26} color={colors.aqua} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.customer.gallery}
              hitSlop={10}
              onPress={() => searchByPhoto(true)}
              style={styles.galleryBtn}>
              <Icon name="image" size={20} color={colors.onAqua} />
            </Pressable>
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

      {photoUri && (identifying || identified) ? (
        <View style={styles.identified}>
          <Image source={{ uri: photoUri }} style={styles.thumb} accessibilityIgnoresInvertColors />
          <View style={{ flex: 1, gap: 2 }}>
            {identifying ? (
              <Text style={styles.muted}>{t.customer.identifying}</Text>
            ) : identified ? (
              <>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {identified.name}
                </Text>
                <Text style={styles.small}>{t.customer.recognition[confidenceLabel(identified.confidence)]}</Text>
              </>
            ) : null}
          </View>
          {identifying ? <ActivityIndicator color={colors.aqua} /> : null}
        </View>
      ) : null}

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
        {r.is_synthetic ? <Text style={styles.demo}>{t.customer.demo}</Text> : null}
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
      <View style={styles.actions}>
        {r.business_lat != null && r.business_lng != null ? (
          <PressableScale
            containerStyle={styles.flex1}
            style={[styles.action, styles.actionPrimary]}
            accessibilityRole="button"
            onPress={() => openDirections(r.search_result_id, r.business_lat!, r.business_lng!, r.business_name)}>
            <Icon name="pin" size={18} color={colors.onAqua} />
            <Text style={[styles.actionText, { color: colors.onAqua }]}>{t.customer.directions}</Text>
          </PressableScale>
        ) : null}
        {r.business_phone ? (
          <PressableScale
            containerStyle={styles.flex1}
            style={styles.action}
            accessibilityRole="button"
            onPress={() => callBusiness(r.search_result_id, r.business_phone!)}>
            <Text style={styles.actionText}>{t.customer.call}</Text>
          </PressableScale>
        ) : null}
      </View>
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
  cameraTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  galleryBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4,17,37,0.12)',
  },
  identified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.surfaceHigh },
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
  demo: {
    ...type.small,
    fontSize: 11,
    color: colors.textMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
  },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    gap: space.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  actionPrimary: { backgroundColor: colors.aqua },
  actionText: { ...type.label, color: colors.text },
  badgeText: { ...type.label, fontSize: 12 },
});
