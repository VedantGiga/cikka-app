import React from 'react';
import { useRouter } from 'expo-router';
import PayScreen from '../../../screens/PayScreen';

export default function PayRoute() {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'add-card':
        router.push('/(main)/add-card');
        break;
      case 'payment-success':
        router.push({ pathname: '/(main)/payment-success' as any, params: data } as any);
        break;
      default:
        break;
    }
  };

  return <PayScreen onNavigate={handleNavigate} onBack={() => router.back()} />;
}
