import '../utils/applyGlobalFont';
import { apiRequest } from '@/api/client';
import React, { useEffect, useState, useRef } from 'react';
import { useRouter, useRootNavigationState } from 'expo-router';
import SplashScreen from '../screens/SplashScreen';
import { useAuth } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSecurity } from '../context/SecurityContext';

export default function Index() {
  const router = useRouter();
  const { token, isLoading: isAuthLoading } = useAuth();
  const { hasSecurityConfigured, isLoadingSecurity } = useSecurity();
  const [minSplashDone, setMinSplashDone] = useState(false);
  const navigatedRef = useRef(false);

  useEffect(() => {
    // If authenticated with security configured, skip splash delay so main app is immediately ready underneath
    if (token && hasSecurityConfigured) {
      setMinSplashDone(true);
      return;
    }

    const timer = setTimeout(() => {
      setMinSplashDone(true);
    }, 2400); // let the full splash animation (logo 1.7s, wordmark 1.8s) play before moving on
    return () => clearTimeout(timer);
  }, [token, hasSecurityConfigured]);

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

    const go = async () => {
      if (!token) {
        router.replace('/(auth)/onboarding');
        return;
      }
      // Enforce mandatory onboarding after a cold start too (first card).
      // If the server can't be reached, fall back to the normal app entry.
      let step: string | undefined;
      try {
        const me = await apiRequest<{ user?: { id?: string; onboardingStep?: string } }>('/user-auth/me', { timeoutMs: 6000 });
        step = me?.user?.onboardingStep;
        // Remember completion so a later glitch or removed card never re-forces onboarding.
        const doneKey = 'onboarding_card_done:' + (me?.user?.id || '');
        if (step === 'DONE') await AsyncStorage.setItem(doneKey, '1').catch(() => {});
        else if (step === 'CARD_REQUIRED' && (await AsyncStorage.getItem(doneKey).catch(() => null))) step = 'DONE';
      } catch {
        step = undefined;
      }
        if (step === 'CARD_REQUIRED') {
          router.replace('/(auth)/first-card' as any);
        } else if (!hasSecurityConfigured) {
          router.replace('/(auth)/security-choice' as any);
        } else {
          // Authenticated with security configured -> main app (AppLockScreen overlay guards)
          router.replace('/(main)/(tabs)/home' as any);
        }
      };
      go().catch((err: any) => {
        navigatedRef.current = false;
        console.warn('[Index] Navigation deferred:', err?.message);
      });
    }, [minSplashDone, isAuthLoading, isLoadingSecurity, token, hasSecurityConfigured, router, rootNavigationState?.key]);

  return <SplashScreen />;
}
