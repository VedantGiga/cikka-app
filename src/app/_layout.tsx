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
import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import '../utils/applyGlobalFont';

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

SplashScreen.preventAutoHideAsync().catch(() => { });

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
  const { isLocked, isBackgrounded } = useSecurity();
  const { token } = useAuth();

  const showLockScreen = Boolean(token && isLocked);

  return (
    <View style={layoutStyles.rootContainer}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#09070c', width: '100%', flex: 1 },
        }}
      >
        <Stack.Screen name="index" />
      </Stack>

      {/* Native Biometric & Android Lock Screen Overlay */}
      {showLockScreen && <AppLockScreen />}

      {/* App Switcher Background Privacy Curtain */}
      {isBackgrounded && (
        <View style={layoutStyles.privacyShield}>
          <LinearGradient
            colors={['#080614', '#050408']}
            style={StyleSheet.absoluteFill}
          />
        </View>
      )}
    </View>
  );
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
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      if (fontError) {
        console.warn('[RootLayout] Font loading failed, continuing with system fallback:', fontError);
      }
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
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
  );
}

const layoutStyles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#09070c',
  },
  privacyShield: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050408',
    zIndex: 999999,
  },
});
