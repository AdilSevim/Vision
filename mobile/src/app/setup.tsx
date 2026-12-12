import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/ui';
import { VisionIdentityMark } from '@/components/vision-identity';
import { t } from '@/i18n';
import { colors, space, type } from '@/theme';

export default function Setup() {
  return (
    <Screen>
      <View style={styles.center}>
        <VisionIdentityMark size={72} />
        <Text style={styles.title}>{t.setup.title}</Text>
        <Text style={styles.body}>{t.setup.body}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', gap: space.lg },
  title: { ...type.title, color: colors.text },
  body: { ...type.body, color: colors.textMuted },
});
