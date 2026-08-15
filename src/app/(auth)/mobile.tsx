import React from 'react';
import { useRouter } from 'expo-router';
import AuthMobileScreen from '../../screens/AuthMobileScreen';

export default function MobileRoute() {
  const router = useRouter();

  return (
    <AuthMobileScreen
      onNavigate={(screen) => {
        if (screen === 'auth-otp') {
          router.push('/(auth)/otp');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
