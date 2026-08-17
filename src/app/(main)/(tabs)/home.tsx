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
        router.push('/(main)/(tabs)/profile');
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
        router.push({ pathname: '/(main)/payment-options' as any, params: data } as any);
        break;
      case 'schedule-options':
        router.push('/(main)/schedule-options');
        break;
      case 'add-card':
        router.push('/(main)/add-card');
        break;
      default:
        break;
    }
  };

  return <HomeScreen onNavigate={handleNavigate} />;
}
