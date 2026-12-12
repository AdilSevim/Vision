import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AvailabilityBadge } from '@/components/availability-badge';
import { Icon } from '@/components/icon';
import { Sheet } from '@/components/sheet';
import { Button } from '@/components/ui';
import { t } from '@/i18n';
import { isTipSeen, logEvent, markTipSeen } from '@/lib/adoption';
import { colors, radius, space, type, type AvailabilityStatus } from '@/theme';

/**
 * One-line first-run tip. Shown once per device, closed with ×, never blocks the screen.
 * The same knowledge stays reachable from Yardım afterwards.
 */
export function FirstRunTip({
  id,
  text,
  actionLabel,
  onAction,
}: {
  id: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let live = true;
    isTipSeen(id).then((seen) => {
      if (!live || seen) return;
      setVisible(true);
      logEvent('onboarding_seen', { tip: id });
    });
    return () => {
      live = false;
    };
  }, [id]);

  if (!visible) return null;
  const close = () => {
    setVisible(false);
    markTipSeen(id);
    logEvent('tip_dismissed', { tip: id });
  };

  return (
    <View style={styles.tip} accessibilityLiveRegion="polite">
      <View style={styles.dot} />
      <View style={styles.tipBody}>
        <Text style={styles.tipText}>{text}</Text>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t.common.close} hitSlop={12} style={styles.close}>
        <Icon name="close" size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const order: AvailabilityStatus[] = [
  'verified_current',
  'customer_reported',
  'catalog_listed',
  'ai_likely',
  'stale',
  'unavailable',
];

/** What each availability badge promises. Builds trust in "Doğrulandı" by being plain about the rest. */
export function BadgeLegend({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <Text style={styles.title}>{t.legend.title}</Text>
      {order.map((s) => (
        <View key={s} style={styles.legendRow}>
          <View style={styles.legendBadge}>
            <AvailabilityBadge status={s} />
          </View>
          <Text style={styles.legendText}>{t.legend.rows[s]}</Text>
        </View>
      ))}
      <Button label={t.common.ok} variant="secondary" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginTop: 7 },
  tipBody: { flex: 1, gap: space.sm },
  tipText: { ...type.body, color: colors.text },
  link: { ...type.label, color: colors.text, textDecorationLine: 'underline' },
  close: { padding: 2 },
  title: { ...type.title, color: colors.text },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  legendBadge: { width: 132 },
  legendText: { ...type.body, color: colors.text, flex: 1 },
});
