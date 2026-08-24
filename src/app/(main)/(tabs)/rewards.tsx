import { useRouter } from 'expo-router';
import React from 'react';
import RewardsScreen from '../../../screens/RewardsScreen';

export default function RewardsRoute({ onSelectTab }: { onSelectTab?: (tab: string) => void }) {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'coupon-detail':
        router.push({
          pathname: '/(main)/coupon-detail',
          params: data ? { brand: data.brand, value: data.value, pts: data.pts } : {},
        });
        break;
      case 'reward-product':
        router.push({
          pathname: '/(main)/reward-product',
          params: data?.item ? { item: JSON.stringify(data.item) } : {},
        });
        break;
      default:
        break;
    }
  };

  return <RewardsScreen onNavigate={handleNavigate} onBack={() => router.back()} />;
}
