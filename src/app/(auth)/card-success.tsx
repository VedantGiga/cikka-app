import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import CardSuccessSplash from '../../screens/CardSuccessSplash';

export default function CardSuccessRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const registeredName = typeof params.registeredName === 'string' ? params.registeredName : '';
  const cardArt = typeof params.cardArt === 'string' ? params.cardArt : undefined;

  const handleComplete = () => {
    router.replace({
      pathname: '/(auth)/welcome-film',
      params: {
        registeredName,
      },
    });
  };

  return <CardSuccessSplash registeredName={registeredName} cardArt={cardArt} onComplete={handleComplete} />;
}

