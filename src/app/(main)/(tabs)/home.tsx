import { useRouter } from 'expo-router';
import React from 'react';
import HomeScreen from '../../../screens/HomeScreen';

export default function HomeRoute({ onSelectTab }: { onSelectTab?: (tab: string) => void }) {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'notifications':
        router.push('/(main)/notifications');
        break;
      case 'profile':
        if (onSelectTab) onSelectTab('profile');
        else router.push('/(main)/profile');
        break;
      case 'wallet':
        router.push('/(main)/wallet');
        break;
      case 'pay':
        if (onSelectTab) onSelectTab('pay');
        else router.push('/(main)/(tabs)/pay');
        break;
      case 'mall':
        if (onSelectTab) onSelectTab('mall');
        else router.push('/(main)/(tabs)/mall');
        break;
      case 'rewards':
        if (onSelectTab) onSelectTab('rewards');
        else router.push('/(main)/(tabs)/rewards');
        break;
      case 'payment-processing':
        router.push({ pathname: '/(main)/payment-processing' as any, params: data } as any);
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

  return <HomeScreen onNavigate={handleNavigate} showBottomNav={!onSelectTab} />;
}
