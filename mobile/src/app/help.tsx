import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon, IconButton } from '@/components/icon';
import { BadgeLegend } from '@/components/onboarding';
import { Button, Notice, Screen } from '@/components/ui';
import { t } from '@/i18n';
import { logEvent, sendSupport } from '@/lib/adoption';
import { useAuth } from '@/providers/auth';
import { colors, radius, space, type } from '@/theme';

const MAX = 1000;

/** Yardım: short answers for the user's role, the badge legend, and a direct line to the team. */
export default function Help() {
  const { profile } = useAuth();
  const role = profile?.role ?? 'customer';
  const pathname = usePathname();
  const faq = role === 'merchant' ? t.help.merchant : t.help.customer;
  const [open, setOpen] = useState<number | null>(0);
  const [legend, setLegend] = useState(false);
  const [body, setBody] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'pending' | 'error'>('idle');

  useEffect(() => logEvent('help_opened', { role }), [role]);

  const send = async () => {
    if (!body.trim() || body.length > MAX || state === 'busy') return;
    setState('busy');
    const res = await sendSupport(body, { role, screen: pathname });
    if (res === 'ok') {
      logEvent('support_sent', { role });
      setBody('');
    }
    setState(res === 'ok' ? 'sent' : res);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t.help.title}
        </Text>
        <IconButton icon="close" label={t.common.close} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>

      <View>
        {faq.map((item, i) => (
          <Pressable
            key={item.q}
            onPress={() => setOpen(open === i ? null : i)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open === i }}
            style={styles.faq}>
            <View style={styles.faqTop}>
              <Text style={styles.q}>{item.q}</Text>
              <View style={{ transform: [{ rotate: open === i ? '90deg' : '0deg' }] }}>
                <Icon name="chevron" size={18} color={colors.textMuted} />
              </View>
            </View>
            {open === i ? <Text style={styles.a}>{item.a}</Text> : null}
          </Pressable>
        ))}
        {role === 'customer' ? (
          <Pressable onPress={() => setLegend(true)} accessibilityRole="button" style={styles.faq}>
            <View style={styles.faqTop}>
              <Text style={styles.q}>{t.legend.title}</Text>
              <Icon name="chevron" size={18} color={colors.textMuted} />
            </View>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.contact}>
        <Text style={styles.contactTitle}>{t.help.contact}</Text>
        <TextInput
          value={body}
          onChangeText={(v) => {
            setBody(v);
            if (state !== 'busy') setState('idle');
          }}
          placeholder={t.help.placeholder}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.accent}
          multiline
          maxLength={MAX + 1}
          style={styles.input}
          accessibilityLabel={t.help.contact}
        />
        {body.length > MAX ? <Text style={styles.error}>{t.help.tooLong}</Text> : null}
        {state === 'sent' ? <Notice>{t.help.sent}</Notice> : null}
        {state === 'pending' ? <Notice>{t.common.soon}</Notice> : null}
        {state === 'error' ? <Notice tone="error">{t.auth.errors.generic}</Notice> : null}
        <Button label={t.help.send} onPress={send} loading={state === 'busy'} disabled={!body.trim() || body.length > MAX} />
      </View>

      <BadgeLegend open={legend} onClose={() => setLegend(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.display, color: colors.text },
  faq: { paddingVertical: space.lg, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
  faqTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  q: { ...type.bodyStrong, color: colors.text, flex: 1 },
  a: { ...type.body, color: colors.textMuted },
  contact: { gap: space.md, marginTop: space.md },
  contactTitle: { ...type.title, color: colors.text },
  input: {
    minHeight: 110,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: radius.md,
    padding: space.lg,
    color: colors.text,
    ...type.body,
  },
  error: { ...type.small, color: colors.danger },
});
