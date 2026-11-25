import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import AuthPanScreen from '../../screens/AuthPanScreen';

export default function PanRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <AuthPanScreen
      data={params}
      onNavigate={(screen, data) => {
        if (screen === 'auth-verify') {
          router.push({
            pathname: '/(auth)/profile-verified',
            params: {
              registeredName: data?.registeredName || '',
              pan: data?.pan || '',
              category: data?.category || '',
              phone: typeof params.phone === 'string' ? params.phone : '',
            },
          });
        }
      }}
      onBack={() => router.back()}
    />
  );
}
