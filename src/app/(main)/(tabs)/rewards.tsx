import { useRouter, useLocalSearchParams } from 'expo-router';
import React from 'react';
import RewardsScreen from '../../../screens/RewardsScreen';

export default function RewardsRoute({
  onSelectTab,
  isActive = true,
  action,
  onClearAction,
}: {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  action?: string | null;
  onClearAction?: () => void;
}) {
  const router = useRouter();
  const { tab: paramTab } = useLocalSearchParams<{ tab?: string }>();

  const normalizeTab = (raw?: string | null): 'real' | 'coupons' | undefined => {
    if (!raw) return undefined;
    if (raw === 'real' || raw === 'products' || raw === 'real-products') return 'real';
    if (raw === 'coupons') return 'coupons';
    return undefined;
  };

  const initialTab = normalizeTab(action) || normalizeTab(paramTab) || 'coupons';
  const [currentTab, setCurrentTab] = React.useState<'real' | 'coupons'>(initialTab);

  React.useEffect(() => {
    const target = normalizeTab(action);
    if (target) {
      setCurrentTab(target);
      onClearAction?.();
    }
  }, [action, onClearAction]);

  React.useEffect(() => {
    const target = normalizeTab(paramTab);
    if (target) {
      setCurrentTab(target);
    }
  }, [paramTab]);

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
      data={{ tab: currentTab }}
      isActive={isActive}
      onNavigate={handleNavigate}
      onBack={() => (onSelectTab ? onSelectTab('home') : router.back())}
    />
  );
}
