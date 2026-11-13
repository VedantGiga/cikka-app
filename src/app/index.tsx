import '../utils/applyGlobalFont';
import React, { useEffect, useState, useRef } from 'react';
import { useRouter, useRootNavigationState } from 'expo-router';
import SplashScreen from '../screens/SplashScreen';
import { useAuth } from '../context/AuthContext';
import { useSecurity } from '../context/SecurityContext';

export default function Index() {
  const router = useRouter();
  const { token, isLoading: isAuthLoading } = useAuth();
  const { hasSecurityConfigured, isLoadingSecurity } = useSecurity();
  const [minSplashDone, setMinSplashDone] = useState(false);
  const navigatedRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinSplashDone(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    // Only navigate once minimum splash delay is over, navigator is ready, AND auth/security state are loaded
    if (
      !minSplashDone ||
      isAuthLoading ||
      isLoadingSecurity ||
      navigatedRef.current ||
      !rootNavigationState?.key
    ) {
      return;
    }

    navigatedRef.current = true;

    try {
      if (!token) {
        router.replace('/(auth)/onboarding');
      } else if (!hasSecurityConfigured) {
        router.replace('/(auth)/security-choice' as any);
      } else {
        // Authenticated with security configured -> main app (AppLockScreen overlay guards)
        router.replace('/(main)/(tabs)/home' as any);
      }
    } catch (err: any) {
      navigatedRef.current = false;
      console.warn('[Index] Navigation deferred:', err?.message);
    }
  }, [minSplashDone, isAuthLoading, isLoadingSecurity, token, hasSecurityConfigured, router, rootNavigationState?.key]);

  return <SplashScreen />;
}
