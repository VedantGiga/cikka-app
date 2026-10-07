import '../utils/applyGlobalFont';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { AuthProvider } from '../context/AuthContext';
import {
  useFonts,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from '@expo-google-fonts/inter';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Inject global Inter font for web rendering matching design system
if (typeof document !== 'undefined') {
  const fontStyle = document.createElement('style');
  fontStyle.type = 'text/css';
  fontStyle.appendChild(document.createTextNode(`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
    *, *::before, *::after {
      font-family: 'Inter', sans-serif !important;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    input, textarea, button, select {
      font-family: 'Inter', sans-serif !important;
    }
  `));
  document.head.appendChild(fontStyle);
}

import { CardProvider } from '../context/CardContext';

import { WishlistProvider } from '../context/WishlistContext';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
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
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <CardProvider>
        <WishlistProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#09070c', width: '100%', flex: 1 } }}>
            <Stack.Screen name="index" />
          </Stack>
        </WishlistProvider>
      </CardProvider>
    </AuthProvider>
  );
}
