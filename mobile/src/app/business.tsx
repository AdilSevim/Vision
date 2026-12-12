import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, IconButton, type IconName } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/ui';
import { VisionIdentityMark } from '@/components/vision-identity';
import { t } from '@/i18n';
import { getMyBusiness, getMyBusinessValue, type BusinessValue, type MyBusiness } from '@/lib/business';
import { useAuth } from '@/providers/auth';
import { colors, radius, space, type } from '@/theme';

type Action = { key: 'voice' | 'photo' | 'requests' | 'shop'; label: string; icon: IconName; primary?: boolean };

// Spec §6: few, big, obvious actions. Voice and photo first; no forms on the home screen.
const actions: Action[] = [
  { key: 'voice', label: t.business.addByVoice, icon: 'mic', primary: true },
  { key: 'photo', label: t.business.addByPhoto, icon: 'camera', primary: true },
  { key: 'requests', label: t.business.requests, icon: 'bell' },
  { key: 'shop', label: t.business.shopInfo, icon: 'store' },
];

export default function Business() {
  const { profile } = useAuth();
  const [hint, setHint] = useState<string | null>(null);
  // undefined = loading, null = no shop yet (or backend not ready).
  const [shop, setShop] = useState<MyBusiness | null | undefined>(undefined);
  const [value, setValue] = useState<BusinessValue | null>(null);
  const firstName = profile?.full_name?.split(' ')[0] ?? '';

  // Refresh when coming back from Dükkânım or Talepler.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyBusiness().then((res) => active && setShop(res.kind === 'ok' ? res.data : null));
      getMyBusinessValue().then((v) => active && setValue(v));
      return () => {
        active = false;
      };
    }, []),
  );

  const onAction = (key: Action['key']) => {
    setHint(null);
    if (key === 'requests') return router.push('/requests');
    if (key === 'shop') return router.push('/shop');
    // Stock needs a shop to live in.
    if (!shop) return setHint(t.scan.noShop);
    router.push({ pathname: '/scan', params: { mode: key } });
  };

  return (
    <Screen>
      <View style={styles.header}>
        <VisionIdentityMark size={36} />
        <IconButton icon="user" label="Hesap" onPress={() => router.push('/account')} />
      </View>

      <View style={{ gap: space.xs }}>
        <Text style={styles.title}>{t.business.greeting(firstName)}</Text>
        {shop ? <Text style={styles.shopName}>{shop.name}</Text> : null}
      </View>

      {shop === null ? (
        <PressableScale accessibilityRole="button" onPress={() => router.push('/shop')} style={styles.setup}>
          <Icon name="store" size={30} color={colors.onAqua} />
          <View style={{ flex: 1 }}>
            <Text style={styles.setupTitle}>{t.shop.setupCta}</Text>
            <Text style={styles.setupSub}>{t.shop.setupSub}</Text>
          </View>
          <Icon name="arrow" color={colors.onAqua} />
        </PressableScale>
      ) : null}

      {value ? (
        <Text style={styles.value}>{t.value.line(value.directions, value.contacts, value.requests_received)}</Text>
      ) : null}

      <View style={styles.grid}>
        {actions.map((a) => (
          <PressableScale
            key={a.key}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            onPress={() => onAction(a.key)}
            containerStyle={styles.cell}
            style={[styles.tile, a.primary && styles.tilePrimary]}>
            <Icon name={a.icon} size={34} color={a.primary ? colors.onAqua : colors.aqua} />
            <Text style={[styles.tileLabel, a.primary && styles.tileLabelPrimary]}>{a.label}</Text>
          </PressableScale>
        ))}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.display, color: colors.text, marginTop: space.lg },
  shopName: { ...type.bodyStrong, color: colors.textMuted },
  setup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    padding: space.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.aqua,
  },
  setupTitle: { ...type.bigAction, color: colors.onAqua },
  setupSub: { ...type.small, color: colors.onAqua, opacity: 0.75 },
  value: { ...type.label, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cell: { flexBasis: '47%', flexGrow: 1 },
  tile: {
    aspectRatio: 1,
    maxHeight: 200,
    padding: space.xl,
    borderRadius: radius.lg,
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tilePrimary: { backgroundColor: colors.aqua, borderColor: colors.aqua },
  tileLabel: { ...type.bigAction, color: colors.text },
  tileLabelPrimary: { color: colors.onAqua },
  hint: { ...type.body, color: colors.textMuted, textAlign: 'center' },
});
