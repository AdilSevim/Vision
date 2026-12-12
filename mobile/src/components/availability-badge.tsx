import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { t } from '@/i18n';
import { availabilityStyle, radius, space, type, type AvailabilityStatus } from '@/theme';

/**
 * Spec §5: the six availability states never look alike. Verified is the only filled badge
 * and carries a check; an AI guess is the only dashed one.
 */
export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const s = availabilityStyle[status] ?? availabilityStyle.ai_likely;
  const label = t.availability[status] ?? t.availability.ai_likely;
  return (
    <View
      style={[styles.badge, { backgroundColor: s.bg, borderColor: s.border }, s.dashed && styles.dashed]}
      accessibilityLabel={label}>
      {status === 'verified_current' ? <Icon name="check" size={13} color={s.fg} /> : null}
      <Text style={[styles.text, { color: s.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.sm - 2,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  dashed: { borderStyle: 'dashed' },
  text: { ...type.label, fontSize: 12, lineHeight: 16 },
});
