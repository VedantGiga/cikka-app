import { useRouter, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useCallback } from 'react';
import MallScreen from '../../../screens/MallScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';

interface MallRouteProps {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
}

function MallRoute({
  onSelectTab,
  isActive = true,
}: MallRouteProps) {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    if (isActive) {
      setGlobalLastActiveTab('mall');
    }
  }, [isActive]);

  const handleNavigate = useCallback((screen: string, data?: any) => {
    if (['home', 'pay', 'mall', 'rewards', 'profile'].includes(screen)) {
      setGlobalLastActiveTab(screen);
      if (onSelectTab) {
        onSelectTab(screen);
      } else {
        router.replace(`/(main)/(tabs)/${screen}` as any);
      }
      return;
    }
    switch (screen) {
      case 'cart':
      case 'mall-cart':
        setGlobalLastActiveTab('mall');
        router.push({ pathname: '/(main)/cart' as any, params: { from: 'mall' } } as any);
        break;
      case 'favorites':
      case 'favourites':
      case 'wishlist':
        setGlobalLastActiveTab('mall');
        router.push({ pathname: '/(main)/mall-category' as any, params: { category: 'wishlist' } } as any);
        break;
      case 'orders':
      case 'track-order':
        router.push('/(main)/orders' as any);
        break;
      case 'mall-category':
        router.push({ pathname: '/(main)/mall-category' as any, params: data } as any);
        break;
      case 'mall-product':
        router.push({ pathname: '/(main)/mall-product' as any, params: data } as any);
        break;
      case 'mall-checkout':
        router.push({ pathname: '/(main)/mall-checkout' as any, params: data } as any);
        break;
      default:
        break;
    }
  }, [onSelectTab, router]);

  const handleBack = useCallback(() => {
    setGlobalLastActiveTab('home');
    if (onSelectTab) {
      onSelectTab('home');
    } else {
      router.back();
    }
  }, [onSelectTab, router]);

  return (
    <MallScreen
      onNavigate={handleNavigate}
      onSelectTab={onSelectTab}
      onBack={handleBack}
      isActive={isActive}
      data={params}
    />
  );
}

export default React.memo(MallRoute);
