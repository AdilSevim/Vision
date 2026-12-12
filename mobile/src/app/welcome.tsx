import { router } from 'expo-router';
import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Button, Screen } from '@/components/ui';
import { VisionIdentityMark, VisionWordmark } from '@/components/vision-identity';
import { t } from '@/i18n';
import { colors, radius, space, type } from '@/theme';

const slideIcons: IconName[][] = [['search', 'camera', 'mic'], ['store', 'pin'], ['arrow']];

/** Three-step intro. One word, one line each; the icons carry the meaning. */
export default function Welcome() {
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width, 520) - space.xl * 2; // matches Screen's column
  const [page, setPage] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(Math.round(e.nativeEvent.contentOffset.x / pageWidth));

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <VisionIdentityMark size={52} animate decorative />
        <VisionWordmark width={92} />
      </View>

      <Text style={styles.headline}>{t.welcome.title}</Text>

      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={styles.pager}>
        {t.intro.map((slide, i) => (
          <View key={slide.title} style={[styles.slide, { width: pageWidth }]}>
            <View style={styles.iconRow}>
              {slideIcons[i].map((name) => (
                <View key={name} style={styles.iconBubble}>
                  <Icon name={name} size={26} color={colors.primary} />
                </View>
              ))}
            </View>
            <Text style={styles.slideTitle}>{slide.title}</Text>
            <Text style={styles.slideBody}>{slide.body}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots} accessibilityRole="adjustable" accessibilityValue={{ min: 1, max: 3, now: page + 1 }}>
        {t.intro.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.actions}>
        <Button label={t.welcome.signUp} onPress={() => router.push('/sign-up')} />
        <Button label={t.welcome.signIn} variant="ghost" onPress={() => router.push('/sign-in')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md },
  headline: { ...type.display, color: colors.text, marginTop: space.xl },
  pager: { flexGrow: 0, marginTop: space.xl },
  slide: { gap: space.md, paddingVertical: space.lg },
  iconRow: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
  iconBubble: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitle: { ...type.title, fontSize: 28, lineHeight: 34, color: colors.primary },
  slideBody: { ...type.body, fontSize: 18, lineHeight: 24, color: colors.textMuted },
  dots: { flexDirection: 'row', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 22, backgroundColor: colors.primary },
  actions: { marginTop: 'auto', gap: space.sm },
});
