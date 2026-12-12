import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Button, Field, Notice, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { isValidEmail } from '@/lib/validate';
import { useAuth, type AuthErrorCode, type Role } from '@/providers/auth';
import { colors, radius, space, type } from '@/theme';

const roles: { value: Role; label: string; icon: IconName }[] = [
  { value: 'customer', label: t.auth.roleCustomer, icon: 'search' },
  { value: 'merchant', label: t.auth.roleMerchant, icon: 'store' },
];

export default function SignUp() {
  const { signUp } = useAuth();
  const [role, setRole] = useState<Role>('customer');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);

  const nameError = touched && !fullName.trim() ? t.auth.errors.nameMissing : null;
  const emailError = touched && !isValidEmail(email) ? t.auth.errors.emailInvalid : null;
  const passwordError = touched && password.length < 6 ? t.auth.errors.passwordShort : null;

  const submit = async () => {
    setTouched(true);
    setError(null);
    if (!fullName.trim() || !isValidEmail(email) || password.length < 6) return;
    setBusy(true);
    const result = await signUp({ email, password, fullName, role });
    setBusy(false);
    if (result.error) setError(result.error);
    else if (result.needsConfirmation) setConfirmSent(true);
    // Otherwise a session exists and the route guard moves the user on.
  };

  if (confirmSent) {
    return (
      <Screen>
        <Text style={styles.title}>{t.auth.signUpTitle}</Text>
        <Notice>{t.auth.checkEmail}</Notice>
        <Button label={t.auth.submitSignIn} onPress={() => router.replace('/sign-in')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={styles.title}>{t.auth.signUpTitle}</Text>

      <View style={styles.roles} accessibilityRole="radiogroup">
        {roles.map((r) => {
          const selected = role === r.value;
          return (
            <Pressable
              key={r.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setRole(r.value)}
              style={[styles.role, selected && styles.roleSelected]}>
              <Icon name={r.icon} size={28} color={selected ? colors.primary : colors.textMuted} />
              <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>{r.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Notice tone="error">{t.auth.errors[error]}</Notice> : null}

      <Field
        label={t.auth.fullName}
        value={fullName}
        onChangeText={setFullName}
        error={nameError}
        autoComplete="name"
        textContentType="name"
      />
      <Field
        label={t.auth.email}
        value={email}
        onChangeText={setEmail}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <Field
        label={t.auth.password}
        value={password}
        onChangeText={setPassword}
        error={passwordError}
        placeholder={t.auth.passwordHint}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />
      <Button label={t.auth.submitSignUp} onPress={submit} loading={busy} />
      <Button label={t.auth.haveAccount} variant="ghost" onPress={() => router.replace('/sign-in')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: colors.text, marginBottom: space.sm },
  roles: { flexDirection: 'row', gap: space.md },
  role: {
    flex: 1,
    minHeight: 104,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  roleSelected: { borderColor: colors.primary, backgroundColor: colors.surfaceHigh },
  roleLabel: { ...type.bodyStrong, color: colors.textMuted },
  roleLabelSelected: { color: colors.text },
});
