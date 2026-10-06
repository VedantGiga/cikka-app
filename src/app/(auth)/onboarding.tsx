import React from 'react';
import { useRouter } from 'expo-router';
import OnboardingScreen from '../../screens/OnboardingScreen';

export default function OnboardingRoute() {
  const router = useRouter();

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
