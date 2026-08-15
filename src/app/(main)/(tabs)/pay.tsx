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
      case 'payment-options':
        router.push('/(main)/payment-options');
        break;
      default:
        break;
    }
  };

  return <PayScreen onNavigate={handleNavigate} onBack={() => router.back()} />;
}
