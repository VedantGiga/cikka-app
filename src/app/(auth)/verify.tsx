import React from 'react';
import { useRouter } from 'expo-router';
import AuthVerifyScreen from '../../screens/AuthVerifyScreen';

export default function VerifyRoute() {
  const router = useRouter();

  return (
    <AuthVerifyScreen
      onNavigate={(screen) => {
        if (screen === 'home') {
          router.replace('/(main)/(tabs)/home' as any);
        }
      }}
      onBack={() => router.back()}
    />
  );
}
