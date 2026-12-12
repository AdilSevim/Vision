import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';

import { Button, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { useAuth } from '@/providers/auth';
import { colors, radius, space, type } from '@/theme';

export default function Account() {
  const { profile, session, signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  return (
    <Screen>
      <View style={styles.card}>
        <Text style={styles.name}>{profile?.full_name || '—'}</Text>
        <Text style={styles.muted}>{session?.user.email}</Text>
        <View style={styles.role}>
          <Text style={styles.roleText}>{t.account.role[profile?.role ?? 'customer']}</Text>
        </View>
      </View>
      <View>
        {profile?.role !== 'merchant' ? <LinkRow icon="list" label={t.account.asked} onPress={() => router.push('/asked')} /> : null}
        <LinkRow icon="help" label={t.account.help} onPress={() => router.push('/help')} />
      </View>
      <View style={{ marginTop: 'auto', gap: space.sm }}>
        <Button
          label={t.account.signOut}
          variant="secondary"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            await signOut();
          }}
        />
        {router.canGoBack() ? <Button label={t.account.close} variant="ghost" onPress={() => router.back()} /> : null}
      </View>
    </Screen>
  );
}

function LinkRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={20} color={colors.textMuted} />
      <Text style={styles.linkText}>{label}</Text>
      <Icon name="chevron" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  linkText: { ...type.bodyStrong, color: colors.text, flex: 1 },
  card: {
    padding: space.xl,
    gap: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  name: { ...type.title, color: colors.text },
  muted: { ...type.body, color: colors.textMuted },
  role: {
    alignSelf: 'flex-start',
    marginTop: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  roleText: { ...type.label, color: colors.primary },
});
