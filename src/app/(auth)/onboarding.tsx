import { useRouter } from 'expo-router';
import React from 'react';
import OnboardingScreen from '../../screens/OnboardingScreen';

export default function OnboardingRoute() {
  const router = useRouter();

  return (
    <OnboardingScreen
      onNavigate={(screen) => {
        if (screen === 'auth-mobile') {
          router.push('/(auth)/mobile');
        }
      }}
    />
  );
}
