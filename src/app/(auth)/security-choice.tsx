import React from 'react';
import { useRouter } from 'expo-router';
import SecurityChoiceScreen from '../../screens/SecurityChoiceScreen';

export default function SecurityChoiceRoute() {
  const router = useRouter();

  const handleSuccess = () => {
    router.replace('/(main)/(tabs)/home' as any);
  };

  return <SecurityChoiceScreen onSuccess={handleSuccess} />;
}

