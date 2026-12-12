import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Field, Notice, Screen } from '@/components/ui';
import { VisionAuthHeader } from '@/components/vision-auth-header';
import { t } from '@/i18n';
import { isValidEmail } from '@/lib/validate';
import { useAuth, type AuthErrorCode } from '@/providers/auth';
import { colors, space, type } from '@/theme';

export default function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthErrorCode | null>(null);

  const emailError = touched && !isValidEmail(email) ? t.auth.errors.emailInvalid : null;
  const passwordError = touched && password.length < 6 ? t.auth.errors.passwordShort : null;

  const submit = async () => {
    setTouched(true);
    setError(null);
    if (!isValidEmail(email) || password.length < 6) return;
    setBusy(true);
    const code = await signIn(email, password);
    setBusy(false);
    // On success the route guard swaps this screen out; nothing else to do.
    if (code) setError(code);
  };

  return (
    <Screen>
      <VisionAuthHeader />
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>{t.auth.signInTitle}</Text>
        <Text style={styles.subtitle}>{t.auth.signInSubtitle}</Text>
      </View>
      {error ? <Notice tone="error">{t.auth.errors[error]}</Notice> : null}
      <Field
        label={t.auth.email}
        value={email}
        onChangeText={setEmail}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <Field
        label={t.auth.password}
        value={password}
        onChangeText={setPassword}
        error={passwordError}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button label={t.auth.submitSignIn} onPress={submit} loading={busy} />
      <Button label={t.auth.noAccount} variant="ghost" onPress={() => router.replace('/sign-up')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: space.sm, gap: space.xs },
  title: { ...type.display, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted },
});
