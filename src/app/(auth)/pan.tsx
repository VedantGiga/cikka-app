import React from 'react';
import { useRouter } from 'expo-router';
import AuthPanScreen from '../../screens/AuthPanScreen';

export default function PanRoute() {
  const router = useRouter();

  return (
    <AuthPanScreen
      onNavigate={(screen) => {
        if (screen === 'auth-verify') {
          router.push('/(auth)/verify');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
