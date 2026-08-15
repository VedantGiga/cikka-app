import React from 'react';
import { useRouter } from 'expo-router';
import RewardsScreen from '../../../screens/RewardsScreen';

export default function RewardsRoute() {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'coupon-detail':
        router.push({
          pathname: '/(main)/coupon-detail',
          params: data ? { brand: data.brand, value: data.value, pts: data.pts } : {},
        });
        break;
      default:
        break;
    }
  };

  return <RewardsScreen onNavigate={handleNavigate} onBack={() => router.back()} />;
}
