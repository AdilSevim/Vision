import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/providers/auth';
import { colors } from '@/theme';

/** Entry point: sends each user to their home. The intro overlay covers the wait. */
export default function Index() {
  const { ready, session, profile } = useAuth();

  if (!isSupabaseConfigured) return <Redirect href="/setup" />;
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (!session) return <Redirect href="/welcome" />;
  return <Redirect href={profile?.role === 'merchant' ? '/business' : '/search'} />;
}
