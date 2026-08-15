import React from 'react';
import { useRouter } from 'expo-router';
import AuthOtpScreen from '../../screens/AuthOtpScreen';

export default function OtpRoute() {
  const router = useRouter();

  return (
    <AuthOtpScreen
      onNavigate={(screen) => {
        if (screen === 'auth-pan') {
          router.push('/(auth)/pan');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
