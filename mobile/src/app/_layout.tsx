import { useFonts } from 'expo-font';
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { VisionIdentityMark, VisionWordmark } from '@/components/vision-identity';
import { isSupabaseConfigured } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/providers/auth';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.primary, text: colors.text },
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
          <StatusBar style="dark" />
          <Routes />
          <LaunchHold fontsReady={fontsReady} />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Who can see what. Guards hide screens; the effect below moves the user when they change. */
function Routes() {
  const { ready, session, profile } = useAuth();
  const signedIn = !!session;
  const role = profile?.role;
  const home = !isSupabaseConfigured
    ? '/setup'
    : !signedIn
      ? '/welcome'
      : role === 'merchant'
        ? '/business'
        : '/search';

  const pathname = usePathname();
  const lastHome = useRef<string | null>(null);

  // When who-is-signed-in changes, the guards drop the current screen and the router falls back
  // to the blank "/". Send the user home explicitly, one tick later so the guards have settled.
  // Other screens (deep links, sign-in → sign-up) are left alone.
  useEffect(() => {
    if (!ready) return;
    const changed = lastHome.current !== null && lastHome.current !== home;
    lastHome.current = home;
    if (!changed && pathname !== '/') return;
    const id = setTimeout(() => router.replace(home), 0);
    return () => clearTimeout(id);
  }, [ready, home, pathname]);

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
        <Stack.Screen name="asked" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && role === 'merchant'}>
        <Stack.Screen name="business" />
        <Stack.Screen name="shop" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="requests" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="scan" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="account" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="help" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="messages" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Show only the mark during actual app startup, never for a fixed delay. */
function LaunchHold({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useAuth();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  if (ready && fontsReady) return null;
  return (
    <View style={styles.overlay} testID="vision-launch" accessibilityViewIsModal>
      {/* 248 dp lockup, matching the native splash (docs/VISION_UI_DIRECTION.md). */}
      <View style={styles.lockup}>
        <VisionIdentityMark size={64} animate />
        <VisionWordmark width={172} />
      </View>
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
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
