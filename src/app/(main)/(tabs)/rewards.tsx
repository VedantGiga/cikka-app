import { useRouter, useLocalSearchParams } from 'expo-router';
import React from 'react';
import RewardsScreen from '../../../screens/RewardsScreen';

export default function RewardsRoute({
  onSelectTab,
  isActive = true,
  action,
}: {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  action?: string | null;
}) {
  const router = useRouter();
  const { tab: paramTab } = useLocalSearchParams<{ tab?: string }>();
  const isProducts =
    action === 'real-products' ||
    action === 'products' ||
    action === 'real' ||
    paramTab === 'products' ||
    paramTab === 'real' ||
    paramTab === 'real-products';
  const derivedTab = isProducts ? 'real' : 'coupons';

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
      case 'reward-cart':
        router.push('/(main)/reward-cart');
        break;
      default:
        if (['home', 'pay', 'mall', 'rewards'].includes(screen)) {
          onSelectTab?.(screen);
        } else {
          router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
        }
        break;
    }
  };

  return (
    <RewardsScreen
      data={{ tab: derivedTab }}
      isActive={isActive}
      onNavigate={handleNavigate}
      onBack={() => router.back()}
    />
  );
}
