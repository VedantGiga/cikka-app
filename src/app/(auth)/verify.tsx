import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthVerifyScreen from '../../screens/AuthVerifyScreen';

export default function VerifyRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <AuthVerifyScreen
      data={params}
      onNavigate={(screen) => {
        if (screen === 'home') {
          router.replace('/(main)/(tabs)/home' as any);
        }
      }}
      onBack={() => router.back()}
    />
  );
}
