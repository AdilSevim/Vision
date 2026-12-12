import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Button, Field, Notice, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { getMyBusiness, saveMyBusiness } from '@/lib/business';
import { geocodeAddress, getCoords, type Coords } from '@/lib/location';
import { colors, radius, space, type } from '@/theme';

/** Dükkânım: three fields and one location tap. Voice setup will fill the same record. */
export default function Shop() {
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyBusiness().then((res) => {
      if (res.kind === 'pending') setPending(true);
      if (res.kind === 'ok' && res.data) {
        setName(res.data.name ?? '');
        setPhone(res.data.phone ?? '');
        setAddress(res.data.address_text ?? '');
        if (res.data.lat != null && res.data.lng != null) setCoords({ lat: res.data.lat, lng: res.data.lng });
      }
      setLoading(false);
    });
  }, []);

  const locate = async () => {
    setLocating(true);
    const c = await getCoords(8000);
    setLocating(false);
    if (c) setCoords(c);
    else setError(t.shop.locationFailed);
  };

  const save = async () => {
    setTouched(true);
    setError(null);
    if (!name.trim()) return;
    setBusy(true);
    // The shop must be on the map to be found: GPS first, else the typed address.
    const at = coords ?? (await geocodeAddress(address));
    if (!at) {
      setBusy(false);
      return setError(t.shop.locationNeeded);
    }
    const ok = await saveMyBusiness({ name, phone, address, lat: at.lat, lng: at.lng });
    setBusy(false);
    if (ok) router.back();
    else setError(t.auth.errors.generic);
  };

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: space.xxxl }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={styles.title}>{t.shop.title}</Text>
      {pending ? <Notice>{t.shop.backendPending}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <Field
        label={t.shop.name}
        value={name}
        onChangeText={setName}
        error={touched && !name.trim() ? t.shop.nameMissing : null}
      />

      <PressableScale accessibilityRole="button" onPress={locate} style={[styles.locate, coords && styles.locateDone]}>
        {locating ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Icon name="pin" size={24} color={coords ? colors.onPrimary : colors.primary} />
        )}
        <Text style={[styles.locateText, coords && { color: colors.onPrimary }]}>
          {coords ? t.shop.locationSet : t.shop.useLocation}
        </Text>
      </PressableScale>

      <Field label={t.shop.address} value={address} onChangeText={setAddress} placeholder={t.shop.addressHint} />
      <Field label={t.shop.phone} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />

      <Button label={t.shop.save} onPress={save} loading={busy} disabled={pending} />
      <Button label={t.account.close} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: colors.text },
  locate: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  locateDone: { backgroundColor: colors.primary },
  locateText: { ...type.bodyStrong, color: colors.primary },
});
