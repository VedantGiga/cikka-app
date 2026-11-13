import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import SecurityChoiceScreen from '../../screens/SecurityChoiceScreen';

export default function SecurityChoiceRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const fromOnboarding = params.fromOnboarding === 'true';
  const registeredName = typeof params.registeredName === 'string' ? params.registeredName : '';

  const handleSuccess = () => {
    if (fromOnboarding) {
      router.replace({
        pathname: '/(auth)/verify',
        params: {
          registeredName,
        },
      });
    } else {
      router.replace('/(main)/(tabs)/home' as any);
    }
  };

  return <SecurityChoiceScreen onSuccess={handleSuccess} />;
}

