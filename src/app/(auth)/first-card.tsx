import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import OnboardingCardScreen from '../../screens/OnboardingCardScreen';

export default function FirstCardRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const registeredName = typeof params.registeredName === 'string' ? params.registeredName : '';

  return (
    <OnboardingCardScreen
      registeredName={registeredName}
      onSuccess={() => {
        router.push({
          pathname: '/(auth)/card-success',
          params: {
            registeredName,
          },
        });
      }}
      onSkip={() => {
        router.push({
          pathname: '/(auth)/security-choice',
          params: {
            registeredName,
            fromOnboarding: 'true',
          },
        });
      }}
    />
  );
}

