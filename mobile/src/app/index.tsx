import { View } from 'react-native';

import { colors } from '@/theme';

/**
 * Placeholder while auth loads (LaunchHold covers it). Routes in _layout sends every user
 * to their home once auth is ready and again whenever the signed-in user changes.
 */
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
}
