import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { VisionIdentityMark, VisionWordmark } from './vision-identity';
import { colors, radius, space } from '@/theme';

export function VisionAuthHeader() {
  return (
    <View style={styles.panel} testID="vision-auth-header">
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice">
          <Path d="M62 0V180 M115 0V180 M285 0V180 M338 0V180 M0 43H400 M0 137H400" stroke={colors.surfaceHigh} strokeWidth={1} />
          <Path d="M85 55V29H111 M289 29H315V55 M85 125V151H111 M289 151H315V125" stroke={colors.border} strokeWidth={1.25} fill="none" />
          <Circle cx="62" cy="137" r="2" fill={colors.border} />
          <Circle cx="338" cy="43" r="2" fill={colors.border} />
        </Svg>
      </View>
      <VisionIdentityMark size={84} animate decorative />
      <VisionWordmark width={103} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 172,
    padding: space.lg,
    gap: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
});
