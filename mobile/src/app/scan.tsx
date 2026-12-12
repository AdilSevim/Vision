import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Button, Field, Notice, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { addToShelf } from '@/lib/business';
import { confidenceLabel, extractOffer, identifyProduct, pickPhoto, type IdentifiedProduct } from '@/lib/identify';
import { useVoiceInput, type VoiceOutcome } from '@/lib/voice';
import { colors, radius, space, type } from '@/theme';

type Step =
  | { kind: 'capture' }
  | { kind: 'working'; photoUri?: string; transcript?: string }
  | { kind: 'confirm'; products: IdentifiedProduct[]; photoUri?: string; transcript?: string }
  | { kind: 'done'; name: string };

/** Spec §6–7: merchant adds stock by photo or voice; AI proposes, the merchant confirms. Nothing is saved unconfirmed. */
export default function Scan() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const voiceMode = mode === 'voice';
  const [step, setStep] = useState<Step>({ kind: 'capture' });
  const [hint, setHint] = useState<string | null>(null);
  const [selected, setSelected] = useState(0);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setStep({ kind: 'capture' });
    setHint(null);
    setSelected(0);
    setName('');
    setQuantity('1');
    setPrice('');
  };

  const propose = (products: IdentifiedProduct[], extra: { photoUri?: string; transcript?: string }) => {
    if (!products.length) {
      setStep({ kind: 'capture' });
      return setHint(t.scan.noMatch);
    }
    setSelected(0);
    setName(products[0].name);
    setStep({ kind: 'confirm', products, ...extra });
  };

  const fromPhoto = async (fromLibrary: boolean) => {
    setHint(null);
    const photo = await pickPhoto(fromLibrary).catch(() => null);
    if (!photo) return;
    setStep({ kind: 'working', photoUri: photo.uri });
    const res = await identifyProduct({ mode: 'scan', photo });
    if (res.kind !== 'ok') {
      setStep({ kind: 'capture' });
      return setHint(
        res.kind === 'pending' ? t.scan.pending : res.kind === 'too_large' ? t.customer.photoTooLarge : t.auth.errors.generic,
      );
    }
    propose(res.result.products, { photoUri: photo.uri });
  };

  const voice = useVoiceInput(async (res: VoiceOutcome) => {
    if (res.kind !== 'ok') {
      return setHint(
        res.kind === 'denied'
          ? t.customer.voiceDenied
          : res.kind === 'empty'
            ? t.customer.voiceEmpty
            : res.kind === 'pending'
              ? t.scan.pending
              : t.auth.errors.generic,
      );
    }
    setStep({ kind: 'working', transcript: res.text });
    const [found, offer] = await Promise.all([
      identifyProduct({ mode: 'scan', query: res.text }),
      extractOffer(res.text),
    ]);
    if (offer.quantity) setQuantity(String(offer.quantity));
    if (offer.unitPrice != null) setPrice(String(offer.unitPrice));
    if (found.kind !== 'ok') {
      setStep({ kind: 'capture' });
      return setHint(found.kind === 'pending' ? t.scan.pending : t.auth.errors.generic);
    }
    propose(found.result.products, { transcript: res.text });
  });

  const qty = Number(quantity.replace(',', '.'));
  const unitPrice = price.trim() ? Number(price.replace(',', '.')) : null;
  const valid = name.trim().length > 0 && qty > 0 && (unitPrice == null || unitPrice >= 0);

  const confirm = async () => {
    if (step.kind !== 'confirm' || !valid || saving) return;
    const p = step.products[selected];
    const edited = name.trim() !== p.name;
    setSaving(true);
    setHint(null);
    const res = await addToShelf([
      {
        name: name.trim(),
        // A renamed item is the merchant's own identity: don't attach the model's brand/model to it.
        brand: edited ? null : p.brand,
        model: edited ? null : p.model,
        category: p.category,
        specifications: edited ? {} : p.specifications,
        confidence: edited ? 1 : p.confidence,
        price: unitPrice,
        quantity: qty,
      },
    ]);
    setSaving(false);
    if (res === 'ok') return setStep({ kind: 'done', name: name.trim() });
    setHint(res === 'no_shop' ? t.scan.noShop : t.auth.errors.generic);
  };

  return (
    <Screen>
      <Text style={styles.title}>{voiceMode ? t.business.addByVoice : t.business.addByPhoto}</Text>

      {step.kind === 'capture' ? (
        voiceMode ? (
          <View style={styles.center}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={voice.state === 'recording' ? t.customer.listening : t.scan.tapToTalk}
              onPress={() => {
                setHint(null);
                voice.toggle();
              }}
              style={[styles.mic, voice.state === 'recording' && styles.micOn]}>
              {voice.state === 'working' ? (
                <ActivityIndicator color={colors.primary} size="large" />
              ) : (
                <Icon name="mic" size={56} color={voice.state === 'recording' ? colors.onPrimary : colors.primary} />
              )}
            </PressableScale>
            <Text style={styles.lead}>
              {voice.state === 'recording' ? t.scan.listening : t.scan.tapToTalk}
            </Text>
            <Text style={styles.example}>{t.scan.voiceExample}</Text>
          </View>
        ) : (
          <View style={{ gap: space.md }}>
            <PressableScale accessibilityRole="button" onPress={() => fromPhoto(false)} style={styles.shoot}>
              <Icon name="camera" size={44} color={colors.onPrimary} />
              <Text style={styles.shootLabel}>{t.scan.takePhoto}</Text>
            </PressableScale>
            <Button label={t.scan.gallery} variant="secondary" onPress={() => fromPhoto(true)} />
          </View>
        )
      ) : null}

      {step.kind === 'working' ? (
        <View style={styles.working}>
          {step.photoUri ? <Image source={{ uri: step.photoUri }} style={styles.photo} /> : null}
          {step.transcript ? <Text style={styles.quote}>“{step.transcript}”</Text> : null}
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>{t.customer.identifying}</Text>
        </View>
      ) : null}

      {step.kind === 'confirm' ? (
        <View style={{ gap: space.lg }}>
          {step.photoUri ? <Image source={{ uri: step.photoUri }} style={styles.photo} /> : null}
          {step.transcript ? <Text style={styles.quote}>“{step.transcript}”</Text> : null}
          {step.products.length > 1 ? <Text style={styles.muted}>{t.scan.which}</Text> : null}
          <View style={{ gap: space.sm }}>
            {step.products.map((p, i) => (
              <Pressable
                key={`${p.name}-${i}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: i === selected }}
                onPress={() => {
                  setSelected(i);
                  setName(p.name);
                }}
                style={[styles.option, i === selected && styles.optionOn]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.optionName}>{p.name}</Text>
                  <Text style={styles.small}>
                    {[p.brand, p.model].filter(Boolean).join(' · ') || t.customer.recognition[confidenceLabel(p.confidence)]}
                  </Text>
                </View>
                <View style={[styles.radio, i === selected && styles.radioOn]} />
              </Pressable>
            ))}
          </View>
          <Field label={t.scan.name} value={name} onChangeText={setName} maxLength={200} />
          <View style={styles.row}>
            <View style={styles.flex1}>
              <Field
                label={t.scan.quantity}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
                error={qty > 0 ? null : t.scan.quantityInvalid}
              />
            </View>
            <View style={styles.flex1}>
              <Field
                label={t.scan.price}
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                placeholder="—"
              />
            </View>
          </View>
          <Button label={t.scan.confirm} onPress={confirm} loading={saving} disabled={!valid} />
          <Button label={t.scan.retry} variant="ghost" onPress={reset} />
        </View>
      ) : null}

      {step.kind === 'done' ? (
        <View style={styles.center}>
          <View style={styles.doneMark}>
            <Icon name="store" size={40} color={colors.onPrimary} />
          </View>
          <Text style={styles.doneName}>{step.name}</Text>
          <Text style={styles.lead}>{t.scan.added}</Text>
          <Button label={t.scan.again} onPress={reset} style={styles.wide} />
        </View>
      ) : null}

      {hint ? <Notice>{hint}</Notice> : null}
      {step.kind !== 'confirm' ? (
        <Button label={t.account.close} variant="ghost" onPress={() => router.back()} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: colors.text },
  center: { alignItems: 'center', gap: space.lg, paddingVertical: space.xl },
  mic: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  micOn: { backgroundColor: colors.primary },
  lead: { ...type.bodyStrong, color: colors.text, textAlign: 'center' },
  example: { ...type.body, color: colors.textFaint, textAlign: 'center' },
  shoot: {
    minHeight: 180,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  shootLabel: { ...type.bigAction, color: colors.onPrimary },
  working: { alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.surface },
  quote: { ...type.body, color: colors.text, textAlign: 'center' },
  muted: { ...type.label, color: colors.textMuted },
  small: { ...type.small, color: colors.textMuted },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionOn: { borderColor: colors.primary },
  optionName: { ...type.bodyStrong, color: colors.text },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border },
  radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  row: { flexDirection: 'row', gap: space.md },
  flex1: { flex: 1 },
  doneMark: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneName: { ...type.title, color: colors.text, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
});
