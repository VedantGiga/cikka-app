import {
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
  useFonts,
} from '@expo-google-fonts/inter';
import { Poppins_500Medium } from '@expo-google-fonts/poppins';
import * as Linking from 'expo-linking';
import { Stack, usePathname, useRootNavigationState, useRouter, useSegments, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import { enableFreeze, enableScreens } from 'react-native-screens';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PhoneViewportScaler } from '../components/common/PhoneViewportScaler';
import { isRewardStoreScreen, setAndroidNavBarDark, setAndroidNavBarLight } from '../utils/navigationBar';
import { getGlobalLastActiveTab, subscribeGlobalActiveTab } from '../utils/activeTabState';
import '../utils/applyGlobalFont';
import '../utils/applyGlobalModalTranslucent';
import { parseCikkaDeepLink, ParsedDeepLink } from '../utils/deepLinks';

import { AddressProvider } from '../context/AddressContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { CardProvider } from '../context/CardContext';
import { CartProvider } from '../context/CartContext';
import { NotificationProvider } from '../context/NotificationContext';
import { RewardCartProvider } from '../context/RewardCartContext';
import { SecurityProvider, useSecurity } from '../context/SecurityContext';
import { WalletProvider } from '../context/WalletContext';
import { WishlistProvider } from '../context/WishlistContext';
import AppLockScreen from '../screens/AppLockScreen';
import AppErrorFallback from '../components/common/AppErrorFallback';
import OfflineBanner from '../components/common/OfflineBanner';
import { trackUserActivity } from '../utils/activityTracker';
import { startRewardsConfigSync } from '../services/rewardsConfig';

SplashScreen.preventAutoHideAsync().catch(() => { });
if (Platform.OS !== 'web') {
  enableScreens(true);
  enableFreeze(true);
}

// Inject global Inter font & responsive resets for web rendering matching design system
if (typeof document !== 'undefined') {
  let meta = document.querySelector('meta[name="viewport"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'viewport');
    document.head.appendChild(meta);
  }
  meta.setAttribute(
    'content',
    'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
  );

  const fontStyle = document.createElement('style');
  fontStyle.type = 'text/css';
  fontStyle.appendChild(
    document.createTextNode(`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
    html, body, #root {
      height: 100% !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      background-color: #040306 !important;
      -webkit-tap-highlight-color: transparent;
    }
    *, *::before, *::after {
      font-family: 'Inter', sans-serif !important;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      box-sizing: border-box;
    }
    input, textarea, button, select {
      font-family: 'Inter', sans-serif !important;
    }
  `)
  );
  document.head.appendChild(fontStyle);
}

function RootSecurityWrapper() {
  const { isLocked, isBackgrounded, isPrompting } = useSecurity();
  const { token, offerNotApplicablePending, clearOfferNotApplicablePending } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();
  const rootNavigationState = useRootNavigationState();
  const [pendingDeepLink, setPendingDeepLink] = useState<ParsedDeepLink | null>(null);
  const lastHandledUrlRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const handleIncomingUrl = useCallback((rawUrl?: string | null) => {
    if (!rawUrl || rawUrl === lastHandledUrlRef.current) return;
    const parsed = parseCikkaDeepLink(rawUrl);
    if (!parsed) return;
    lastHandledUrlRef.current = rawUrl;
    // Referral invites are routed by app/+native-intent.tsx → /invite-gate (handles both
    // logged-in and logged-out users). Nothing to do here, so they're never handled twice.
    if (parsed.inviteCode) {
      return;
    }
    setPendingDeepLink(parsed);
  }, []);

  useEffect(() => {
    let mounted = true;
    Linking.getInitialURL()
      .then((initialUrl) => {
        if (mounted && initialUrl) {
          handleIncomingUrl(initialUrl);
        }
      })
      .catch(() => { });

    const sub = Linking.addEventListener('url', ({ url }) => {
      if (url) {
        handleIncomingUrl(url);
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [handleIncomingUrl]);

  useEffect(() => {
    const inMainStack = Array.isArray(segments) && segments[0] === '(main)';
    if (!rootNavigationState?.key || !token || isLocked || !inMainStack) {
      return;
    }
    if (offerNotApplicablePending) {
      clearOfferNotApplicablePending();
      router.push('/offer-not-applicable' as any);
      return;
    }
    if (!pendingDeepLink) {
      return;
    }
    const target = pendingDeepLink;
    setPendingDeepLink(null);
    router.push({
      pathname: target.pathname as any,
      params: target.params,
    });
  }, [pendingDeepLink, offerNotApplicablePending, clearOfferNotApplicablePending, rootNavigationState?.key, token, isLocked, segments, router]);

  // Synchronize Android 3-button navigation bar:
  // - Background is ALWAYS transparent on all screens.
  // - Buttons are WHITE on all Reward Store screens.
  // - Buttons are BLACK on all other screens.
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const syncNavBar = (activeTab?: string) => {
      const inTabs = Array.isArray(segments) && segments[0] === '(main)' && segments[1] === '(tabs)';
      const currentTab = activeTab ?? getGlobalLastActiveTab();
      const isReward = inTabs
        ? currentTab === 'rewards'
        : isRewardStoreScreen(segments) || isRewardStoreScreen(pathname);

      if (isReward) {
        setAndroidNavBarLight();
      } else {
        setAndroidNavBarDark();
      }
    };

    syncNavBar();

    const unsub = subscribeGlobalActiveTab((tab) => {
      syncNavBar(tab);
    });

    return () => {
      unsub();
    };
  }, [segments, pathname]);

  useEffect(() => {
    if (!token || !pathname) return;
    trackUserActivity(pathname, 'SCREEN_VIEW');
  }, [token, pathname]);

  const showLockScreen = Boolean(token && isLocked);

  return (
    <View style={layoutStyles.rootContainer}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {/* "No internet" bar (takes layout space, so it never covers a screen header) */}
      <OfflineBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#09090B', width: '100%', flex: 1 },
          animation: 'none',
          navigationBarColor: 'transparent',
          navigationBarTranslucent: true,
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="(auth)" options={{ animation: 'none' }} />
        <Stack.Screen
          name="(main)"
          options={{
            animation: 'none',
            contentStyle: { backgroundColor: '#FFFFFF', width: '100%', flex: 1 },
          }}
        />
      </Stack>

      {/* Cold-Launch Native Biometric / Device Lock Overlay */}
      {showLockScreen && <AppLockScreen />}

      {/* App-triggered Setu card bill refetch & due reminder host */}

      {/* App Switcher Privacy Curtain */}
      {isBackgrounded && !showLockScreen && !isPrompting && (
        <View style={layoutStyles.privacyShield} />
      )}
    </View>
  );
}

/**
 * Expo Router renders this instead of a blank screen when any screen throws while rendering.
 * `retry` re-mounts the failed route.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error('[ErrorBoundary]', error?.message);
  }, [error]);
  return <AppErrorFallback error={error} onRetry={() => { retry().catch(() => { }); }} />;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter: Inter_400Regular,
    'Inter-Light': Inter_300Light,
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
    'Inter-ExtraBold': Inter_800ExtraBold,
    'Inter-Black': Inter_900Black,
    Inter_300Light,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
    // Splash screen wordmark
    'Poppins-Medium': Poppins_500Medium,
  });

  // Reward logic (Cikka Mall / Cikka Pay) is managed from the Founder Note dashboard.
  useEffect(() => startRewardsConfigSync(), []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      if (fontError) {
        console.warn('[RootLayout] Font loading failed, continuing with system fallback:', fontError);
      }
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [fontsLoaded, fontError]);

  // Never return null on initial render so Expo Router always mounts the root navigator
  return (
    <SafeAreaProvider>
      <PhoneViewportScaler>
        {/* Required for UI-thread gestures (e.g. instant bottom-nav taps). Plain flex:1 view, no visual change. */}
        <GestureHandlerRootView style={layoutStyles.gestureRoot}>
          <AuthProvider>
            <SecurityProvider>
              <CardProvider>
                <AddressProvider>
                  <WishlistProvider>
                    <CartProvider>
                      <NotificationProvider>
                        <WalletProvider>
                          <RewardCartProvider>
                            <RootSecurityWrapper />
                          </RewardCartProvider>
                        </WalletProvider>
                      </NotificationProvider>
                    </CartProvider>
                  </WishlistProvider>
                </AddressProvider>
              </CardProvider>
            </SecurityProvider>
          </AuthProvider>
        </GestureHandlerRootView>
      </PhoneViewportScaler>
    </SafeAreaProvider>
  );
}

const layoutStyles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  rootContainer: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  privacyShield: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    zIndex: 999999,
  },
});
