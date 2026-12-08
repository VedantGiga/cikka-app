import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthProfileVerifiedScreen from '../../screens/AuthProfileVerifiedScreen';

export default function ProfileVerifiedRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const registeredName = typeof params.registeredName === 'string' ? params.registeredName : '';
  const pan = typeof params.pan === 'string' ? params.pan : '';
  const phone = typeof params.phone === 'string' ? params.phone : '';

  const handleContinue = () => {
    router.push({
      pathname: '/(auth)/first-card',
      params: {
        registeredName,
        pan,
        phone,
      },
    });
  };

  return (
    <AuthProfileVerifiedScreen
      onContinue={handleContinue}
      onRetry={() => router.back()}
      data={params}
    />
  );
}

