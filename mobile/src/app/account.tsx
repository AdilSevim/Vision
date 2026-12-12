import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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

const styles = StyleSheet.create({
  card: {
    padding: space.xl,
    gap: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
    borderColor: colors.aqua,
  },
  roleText: { ...type.label, color: colors.aqua },
});
