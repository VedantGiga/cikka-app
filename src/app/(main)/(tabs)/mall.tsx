import { useRouter } from 'expo-router';
import React from 'react';
import MallScreen from '../../../screens/MallScreen';

export default function MallRoute({ onSelectTab }: { onSelectTab?: (tab: string) => void }) {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'cart':
        router.push('/(main)/cart');
        break;
      case 'favorites':
        router.push('/(main)/favorites');
        break;
      case 'mall-category':
        router.push({ pathname: '/(main)/mall-category' as any, params: data } as any);
        break;
      case 'mall-product':
        router.push({ pathname: '/(main)/mall-product' as any, params: data } as any);
        break;
      default:
        break;
    }
  };

  return <MallScreen onNavigate={handleNavigate} onBack={() => router.back()} />;
}
