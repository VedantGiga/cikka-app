import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import CardSuccessSplash from '../../screens/CardSuccessSplash';

export default function CardSuccessRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const registeredName = typeof params.registeredName === 'string' ? params.registeredName : '';

  const handleComplete = () => {
    router.replace({
      pathname: '/(auth)/security-choice',
      params: {
        registeredName,
        fromOnboarding: 'true',
      },
    });
  };

  return <CardSuccessSplash registeredName={registeredName} onComplete={handleComplete} />;
}

