import React from 'react';
import { useRouter } from 'expo-router';
import MallScreen from '../../../screens/MallScreen';

export default function MallRoute() {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'cart':
        router.push('/(main)/cart');
        break;
      default:
        break;
    }
  };

  return <MallScreen onNavigate={handleNavigate} onBack={() => router.back()} />;
}
