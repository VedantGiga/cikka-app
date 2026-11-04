import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSecurity } from '../../context/SecurityContext';
import AuthVerifyScreen from '../../screens/AuthVerifyScreen';

export default function VerifyRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { hasSecurityConfigured } = useSecurity();

  return (
    <AuthVerifyScreen
      data={params}
      onNavigate={(screen) => {
        if (screen === 'home') {
          if (!hasSecurityConfigured) {
            router.replace('/(auth)/security-choice' as any);
          } else {
            router.replace('/(main)/(tabs)/home' as any);
          }
        }
      }}
      onBack={() => router.back()}
    />
  );
}
