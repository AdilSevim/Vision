import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AvailabilityBadge } from '@/components/availability-badge';
import { FeedbackCard } from '@/components/feedback-card';
import { Icon, IconButton } from '@/components/icon';
import { BadgeLegend, FirstRunTip } from '@/components/onboarding';
import { PressableScale } from '@/components/pressable-scale';
import { Sheet } from '@/components/sheet';
import { Button, Notice, Screen } from '@/components/ui';
import { VisionLockup } from '@/components/vision-identity';
import { t } from '@/i18n';
import { logEvent } from '@/lib/adoption';
import { startConversation } from '@/lib/messages';
import { confidenceLabel, identifyProduct, pickPhoto, type IdentifiedProduct } from '@/lib/identify';
import { getCoords } from '@/lib/location';
import { searchLocalProducts, type SearchOutcome, type SearchResult } from '@/lib/search';
import {
  callBusiness,
  getFeedbackPrompts,
  openDirections,
  requestAvailability,
  type FeedbackPrompt,
} from '@/lib/visits';
import { useVoiceInput, type VoiceOutcome } from '@/lib/voice';
import { colors, radius, space, touch, type } from '@/theme';

const examples = t.customer.examples;

export default function Search() {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [prompts, setPrompts] = useState<FeedbackPrompt[]>([]);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [legend, setLegend] = useState(false);

  // Ask "Buldun mu?" when the user comes back (e.g. from the maps app).
  useEffect(() => {
    const load = () => getFeedbackPrompts().then(setPrompts);
    load();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && load());
    return () => sub.remove();
  }, []);

  const run = async (text = query) => {
    if (!text.trim() || busy) return;
    setQuery(text);
    setSearched(text.trim());
    setHint(null);
    setBusy(true);
    setOutcome(await searchLocalProducts(text, await getCoords()));
    setBusy(false);
  };

  const voice = useVoiceInput((res: VoiceOutcome) => {
    if (res.kind === 'ok') return run(res.text);
    setHint(
      res.kind === 'denied'
        ? t.customer.voiceDenied
        : res.kind === 'empty'
          ? t.customer.voiceEmpty
          : res.kind === 'pending'
            ? t.customer.voicePending
            : t.auth.errors.generic,
    );
  });
  const startVoice = () => {
    setHint(null);
    voice.toggle();
  };

  // Photo search: identify the product first, then search for it (spec §4).
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [identifying, setIdentifying] = useState(false);
  const [identified, setIdentified] = useState<IdentifiedProduct | null>(null);

  const searchByPhoto = async (fromLibrary: boolean) => {
    setPhotoMenu(false);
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

  const openLegend = () => {
    logEvent('legend_opened', { from: 'search' });
    setLegend(true);
  };

  const recording = voice.state === 'recording';

  return (
    <Screen>
      <View style={styles.header}>
        <VisionLockup height={26} />
        <View style={styles.headerActions}>
          <IconButton icon="list" label={t.asked.title} onPress={() => router.push('/asked')} />
          <IconButton icon="message" label={t.messages.title} onPress={() => router.push('/messages')} />
          <IconButton icon="user" label="Hesap" onPress={() => router.push('/account')} />
        </View>
      </View>

      {prompts[0] ? (
        <FeedbackCard
          key={prompts[0].search_result_id}
          prompt={prompts[0]}
          onDone={() => setPrompts((p) => p.slice(1))}
        />
      ) : (
        <FirstRunTip id="customer-search" text={t.tips.customer} actionLabel={t.legend.open} onAction={openLegend} />
      )}

      <Text style={styles.title} accessibilityRole="header">
        {t.customer.searchTitle}
      </Text>

      <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={t.customer.searchField}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.accent}
          returnKeyType="search"
          onSubmitEditing={() => run()}
          style={styles.searchInput}
          accessibilityLabel={t.customer.searchField}
        />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t.customer.search}
          accessibilityState={{ disabled: !query.trim() }}
          onPress={() => run()}
          style={styles.searchGo}>
          <Icon name="search" size={22} color={colors.onPrimary} />
        </PressableScale>
      </View>

      <View style={styles.shortcuts}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPhotoMenu(true)}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
          <Icon name="camera" size={20} />
          <Text style={styles.shortcutText}>{t.customer.photoSearch}</Text>
        </Pressable>
        <View style={styles.shortcutDivider} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recording ? t.customer.listening : t.customer.voiceSearch}
          accessibilityState={{ busy: voice.state === 'working' }}
          onPress={startVoice}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
          {voice.state === 'working' ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <View style={recording ? styles.recDot : undefined}>
              <Icon name="mic" size={20} color={recording ? colors.onPrimary : colors.text} />
            </View>
          )}
          <Text style={styles.shortcutText}>{recording ? t.customer.listening : t.customer.voiceSearch}</Text>
        </Pressable>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}

      {photoUri && (identifying || identified) ? (
        <View style={styles.identified}>
          <Image source={{ uri: photoUri }} style={styles.thumbImg} accessibilityIgnoresInvertColors />
          <View style={styles.flex1}>
            {identifying ? (
              <Text style={styles.muted}>{t.customer.identifying}</Text>
            ) : identified ? (
              <>
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {identified.name}
                </Text>
                <Text style={styles.small}>{t.customer.recognition[confidenceLabel(identified.confidence)]}</Text>
              </>
            ) : null}
          </View>
          {identifying ? <ActivityIndicator color={colors.text} /> : null}
        </View>
      ) : null}

      <View style={styles.rule} />

      {busy ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.text} />
          <Text style={styles.muted}>{t.customer.searching}</Text>
        </View>
      ) : outcome ? (
        <Results query={searched} outcome={outcome} onRetry={() => run()} onLegend={openLegend} />
      ) : (
        <View style={styles.examples}>
          <Text style={styles.small}>{t.customer.exampleLabel}</Text>
          {examples.slice(0, 3).map((ex) => (
            <Pressable
              key={ex}
              onPress={() => run(ex)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.exampleRow, pressed && styles.pressed]}>
              <Text style={styles.example}>{ex}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <Sheet open={photoMenu} onClose={() => setPhotoMenu(false)}>
        <Text style={styles.sheetTitle}>{t.customer.photoSearch}</Text>
        <Button label={t.scan.takePhoto} onPress={() => searchByPhoto(false)} />
        <Button label={t.scan.gallery} variant="secondary" onPress={() => searchByPhoto(true)} />
      </Sheet>
      <BadgeLegend open={legend} onClose={() => setLegend(false)} />
    </Screen>
  );
}

function Results({
  query,
  outcome,
  onRetry,
  onLegend,
}: {
  query: string;
  outcome: SearchOutcome;
  onRetry: () => void;
  onLegend: () => void;
}) {
  const [selected, setSelected] = useState<SearchResult | null>(null);
  if (outcome.kind === 'backend_pending') return <Notice>{t.customer.backendPending}</Notice>;
  if (outcome.kind === 'error')
    return (
      <View style={{ gap: space.md }}>
        <Notice tone="error">{t.auth.errors.generic}</Notice>
        <Button label={t.common.retry} variant="secondary" onPress={onRetry} />
      </View>
    );
  const hasDemo = outcome.results.some((r) => r.is_synthetic);
  return (
    <View>
      <Text style={styles.small}>{t.customer.resultsLabel}</Text>
      <Text style={styles.query} numberOfLines={2}>
        {query}
      </Text>
      <View style={styles.resultsMeta}>
        {hasDemo ? <Text style={styles.small}>{t.customer.demo}</Text> : <View />}
        <Pressable onPress={onLegend} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.link}>{t.legend.open}</Text>
        </Pressable>
      </View>
      {outcome.results.length === 0 ? (
        <Notice>{t.customer.noResults}</Notice>
      ) : (
        outcome.results.map((r) => (
          <ResultRow key={`${r.business_id}-${r.product_id ?? r.product_name}`} r={r} onPress={() => setSelected(r)} />
        ))
      )}
      <ResultSheet r={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

function ShopThumb({ size }: { size: number }) {
  // No verified shop photos yet: a plain store icon, never a stock photo passed off as the shop.
  return (
    <View style={[styles.thumb, { width: size, height: size }]}>
      <Icon name="store" size={size * 0.4} color={colors.textMuted} />
    </View>
  );
}

function ResultRow({ r, onPress }: { r: SearchResult; onPress: () => void }) {
  const meta = [r.distance_m != null ? t.customer.away(r.distance_m) : null, r.is_synthetic ? t.customer.demo : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <ShopThumb size={60} />
      <View style={styles.rowBody}>
        {meta ? <Text style={styles.small}>{meta}</Text> : null}
        <Text style={styles.rowTitle} numberOfLines={1}>
          {r.business_name}
        </Text>
        <Text style={styles.rowProduct} numberOfLines={2}>
          {r.product_name}
          {r.price != null ? ` · ${t.customer.price(r.price, r.currency)}` : ''}
        </Text>
        <StatusLine r={r} />
      </View>
    </Pressable>
  );
}

function StatusLine({ r }: { r: SearchResult }) {
  return (
    <View style={styles.statusLine}>
      <AvailabilityBadge status={r.availability_status} />
      {r.availability_status === 'ai_likely' ? (
        <Text style={styles.small}>{t.customer.notVerified}</Text>
      ) : r.last_verified_at ? (
        <Text style={styles.small}>{t.customer.checkedAt(r.last_verified_at)}</Text>
      ) : null}
    </View>
  );
}

function ResultSheet({ r, onClose }: { r: SearchResult | null; onClose: () => void }) {
  return (
    <Sheet open={!!r} onClose={onClose}>
      {r ? <ResultDetails key={`${r.business_id}-${r.product_id ?? r.product_name}`} r={r} onClose={onClose} /> : null}
    </Sheet>
  );
}

function ResultDetails({ r, onClose }: { r: SearchResult; onClose: () => void }) {
  // Demand loop: only real shops can be asked; a verified result needs no question.
  const canAsk = !r.is_synthetic && r.availability_status !== 'verified_current' && !!r.search_event_id;
  const canCall = !!r.business_phone && !r.is_synthetic;
  const [ask, setAsk] = useState<'idle' | 'busy' | 'sent' | 'closed' | 'error'>('idle');
  const [msg, setMsg] = useState<'idle' | 'busy' | 'closed' | 'pending' | 'error'>('idle');

  const onAsk = async () => {
    if (ask === 'busy' || ask === 'sent') return;
    setAsk('busy');
    setAsk(await requestAvailability(r.search_event_id!, r.business_id));
  };

  return (
    <>
      <View style={styles.hero}>
        <Icon name="store" size={44} color={colors.textMuted} />
        {r.is_synthetic ? <Text style={[styles.small, styles.heroTag]}>{t.customer.demo}</Text> : null}
      </View>
      <View style={{ gap: space.xs }}>
        {r.distance_m != null ? <Text style={styles.small}>{t.customer.away(r.distance_m)}</Text> : null}
        <Text style={styles.sheetTitle}>{r.business_name}</Text>
        <Text style={styles.rowProduct}>
          {r.product_name}
          {r.price != null ? ` · ${t.customer.price(r.price, r.currency)}` : ''}
        </Text>
      </View>
      <StatusLine r={r} />
      {r.reason ? (
        <View style={{ gap: 2 }}>
          <Text style={styles.small}>{t.customer.why}</Text>
          <Text style={styles.reason}>{r.reason}</Text>
        </View>
      ) : null}

      {r.business_lat != null && r.business_lng != null ? (
        <Button
          label={t.customer.directions}
          onPress={() => openDirections(r.search_result_id, r.business_lat!, r.business_lng!, r.business_name)}
        />
      ) : null}
      <View style={styles.sheetRow}>
        {canCall ? (
          <SheetAction
            icon="phone"
            label={t.customer.callShop}
            onPress={() => {
              logEvent('call_tapped');
              callBusiness(r.search_result_id, r.business_phone!);
            }}
          />
        ) : null}
        <SheetAction
          icon="message"
          label={t.customer.message}
          onPress={async () => {
            if (msg === 'busy') return;
            logEvent('message_tapped');
            // Demo shops have no owner to answer: say so instead of opening a dead thread.
            if (r.is_synthetic) return setMsg('closed');
            setMsg('busy');
            const res = await startConversation(r.business_id);
            if (res.kind !== 'ok') return setMsg(res.kind);
            setMsg('idle');
            onClose(); // the sheet is a Modal: close it or it stays above the chat
            router.push({ pathname: '/chat/[id]', params: { id: res.id, title: r.business_name } });
          }}
        />
      </View>
      {msg === 'closed' || msg === 'pending' || msg === 'error' ? (
        <Text style={styles.small}>
          {msg === 'closed' ? t.messages.closed : msg === 'pending' ? t.common.soon : t.auth.errors.generic}
        </Text>
      ) : null}
      {canAsk ? (
        <Button
          label={ask === 'sent' ? t.customer.asked : t.customer.ask}
          variant="secondary"
          loading={ask === 'busy'}
          disabled={ask === 'sent'}
          onPress={onAsk}
        />
      ) : null}
      {ask === 'closed' || ask === 'error' ? (
        <Text style={styles.small}>{ask === 'closed' ? t.customer.askClosed : t.auth.errors.generic}</Text>
      ) : null}
    </>
  );
}

function SheetAction({ icon, label, onPress }: { icon: 'phone' | 'message'; label: string; onPress: () => void }) {
  return (
    <PressableScale containerStyle={styles.flex1} style={styles.sheetAction} accessibilityRole="button" onPress={onPress}>
      <Icon name={icon} size={19} />
      <Text style={styles.shortcutText}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', gap: space.sm },
  title: { ...type.display, color: colors.text, marginTop: space.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 60,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    paddingLeft: space.lg,
    paddingRight: 6,
  },
  searchBoxFocused: { borderColor: colors.text },
  searchInput: { flex: 1, minHeight: 52, color: colors.text, ...type.body, fontSize: 17 },
  searchGo: {
    width: touch,
    height: touch,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcuts: { flexDirection: 'row', alignItems: 'stretch' },
  shortcut: {
    flex: 1,
    minHeight: touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  shortcutDivider: { width: 1, backgroundColor: colors.border, marginVertical: space.xs },
  shortcutText: { ...type.label, color: colors.text },
  recDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.dangerFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  flex1: { flex: 1 },
  hint: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  rule: { height: 1, backgroundColor: colors.border },
  identified: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  thumbImg: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: colors.surface },
  examples: { gap: space.xs },
  exampleRow: { minHeight: touch, justifyContent: 'center' },
  example: { ...type.bodyStrong, color: colors.text },
  state: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
  muted: { ...type.label, color: colors.textMuted },
  small: { ...type.small, color: colors.textMuted },
  link: { ...type.label, color: colors.text, textDecorationLine: 'underline' },
  query: { ...type.display, color: colors.text, marginTop: 2 },
  resultsMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: space.md,
    marginTop: space.xs,
  },
  row: {
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: space.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  thumb: { borderRadius: radius.sm, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, gap: 3 },
  rowTitle: { ...type.bodyStrong, color: colors.text },
  rowProduct: { ...type.body, color: colors.text },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap', marginTop: 2 },
  hero: {
    height: 150,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTag: { position: 'absolute', left: space.md, bottom: space.sm },
  sheetTitle: { ...type.title, color: colors.text },
  reason: { ...type.body, color: colors.text },
  sheetRow: { flexDirection: 'row', gap: space.sm },
  sheetAction: {
    minHeight: touch + 4,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
});
