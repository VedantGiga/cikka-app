import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import OnboardingCardScreen from '../../screens/OnboardingCardScreen';

export default function FirstCardRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const registeredName = typeof params.registeredName === 'string' ? params.registeredName : '';
  const phone = typeof params.phone === 'string' ? params.phone : '';

  const proceedToNext = (cardholderName?: string, cardArt?: string) => {
    const finalName = cardholderName || registeredName;
    router.push({
      pathname: '/(auth)/card-success',
      params: {
        registeredName: finalName,
        ...(cardArt ? { cardArt } : {}),
      },
    });
  };

  return (
    <OnboardingCardScreen
      registeredName={registeredName}
      phone={phone}
      onSuccess={proceedToNext}
    />
  );
}

