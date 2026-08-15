import React from 'react';
import { useRouter } from 'expo-router';
import HomeScreen from '../../../screens/HomeScreen';

export default function HomeRoute() {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'notifications':
        router.push('/(main)/notifications');
        break;
      case 'profile':
        router.push('/(main)/profile');
        break;
      case 'wallet':
        router.push('/(main)/wallet');
        break;
      case 'pay':
        router.push('/(main)/(tabs)/pay');
        break;
      case 'mall':
        router.push('/(main)/(tabs)/mall');
        break;
      case 'rewards':
        router.push('/(main)/(tabs)/rewards');
        break;
      case 'payment-options':
        router.push('/(main)/payment-options');
        break;
      case 'schedule-options':
        router.push('/(main)/schedule-options');
        break;
      default:
        break;
    }
  };

  return <HomeScreen onNavigate={handleNavigate} />;
}
