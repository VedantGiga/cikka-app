import { useFocusEffect, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useRef } from 'react';
import OnboardingScreen from '../../screens/OnboardingScreen';
import { resetPushGuard, shouldAllowPush } from '../../utils/mainNavigation';

export default function OnboardingRoute() {
  const router = useRouter();
  const segments = useSegments();
  const isOnboardingTop = Array.isArray(segments) && segments[segments.length - 1] === 'onboarding';
  const isOnboardingTopRef = useRef(isOnboardingTop);
  isOnboardingTopRef.current = isOnboardingTop;
  const navLockRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      navLockRef.current = false;
      resetPushGuard();
    }, [])
  );

  return (
    <OnboardingScreen
      onNavigate={(screen) => {
        if (screen === 'auth-mobile') {
          if (!isOnboardingTopRef.current || navLockRef.current || !shouldAllowPush('auth-mobile')) {
            return;
          }
          navLockRef.current = true;
          router.push('/(auth)/mobile');
        }
      }}
    />
  );
}
