import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import OnboardingScreen from '../../screens/OnboardingScreen';
import { useAuth } from '../../context/AuthContext';
import { useSecurity } from '../../context/SecurityContext';

export default function OnboardingRoute() {
  const router = useRouter();
  const { token, isLoading } = useAuth();
  const { hasSecurityConfigured, isLoadingSecurity } = useSecurity();

  // If user is already authenticated, forward them to the secured app
  useEffect(() => {
    if (!isLoading && !isLoadingSecurity && token) {
      if (!hasSecurityConfigured) {
        router.replace('/(auth)/security-choice' as any);
      } else {
        router.replace('/(main)/(tabs)/home' as any);
      }
    }
  }, [token, isLoading, isLoadingSecurity, hasSecurityConfigured, router]);

  return (
    <OnboardingScreen
      onNavigate={(screen, data) => {
        if (screen === 'auth-mobile') {
          router.push({
            pathname: '/(auth)/mobile',
            params: { isSignIn: data?.isSignIn ? 'true' : 'false' },
          });
        }
      }}
    />
  );
}
