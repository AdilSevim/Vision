import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { VisionIdentityMark } from '@/components/vision-identity';
import { isSupabaseConfigured } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/providers/auth';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.aqua, text: colors.text },
};

export default function RootLayout() {
  // Brand fonts from brand/type/fonts. On failure the app falls back to system fonts.
  const [fontsLoaded, fontError] = useFonts({
    'Poppins-ExtraBold': require('@/assets/fonts/Poppins-ExtraBold.ttf'),
    'Poppins-Bold': require('@/assets/fonts/Poppins-Bold.ttf'),
    'Poppins-SemiBold': require('@/assets/fonts/Poppins-SemiBold.ttf'),
    Inter: require('@/assets/fonts/Inter-Variable.ttf'),
  });
  const fontsReady = fontsLoaded || !!fontError;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navTheme}>
        <AuthProvider>
          <StatusBar style="light" />
          <Routes />
          <LaunchHold fontsReady={fontsReady} />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Who can see what. Switching a guard sends the user to the first allowed screen. */
function Routes() {
  const { session, profile } = useAuth();
  const signedIn = !!session;
  const role = profile?.role;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!isSupabaseConfigured}>
        <Stack.Screen name="setup" />
      </Stack.Protected>
      <Stack.Protected guard={isSupabaseConfigured && !signedIn}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="sign-in" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="sign-up" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && role === 'customer'}>
        <Stack.Screen name="search" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && role === 'merchant'}>
        <Stack.Screen name="business" />
        <Stack.Screen name="shop" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="requests" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="account" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** While the session and fonts load, match the static native splash mark. */
function LaunchHold({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useAuth();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  if (ready && fontsReady) return null;
  return (
    <View style={styles.overlay}>
      <VisionIdentityMark size={112} decorative />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
