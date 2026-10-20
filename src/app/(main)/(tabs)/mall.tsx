import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import MallScreen from '../../../screens/MallScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';

export default function MallRoute({
  onSelectTab,
  isActive = true,
}: {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    if (isActive) {
      setGlobalLastActiveTab('mall');
    }
  }, [isActive]);

  const handleNavigate = (screen: string, data?: any) => {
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
  };

  return (
    <MallScreen
      onNavigate={handleNavigate}
      onSelectTab={onSelectTab}
      onBack={() => router.back()}
      isActive={isActive}
    />
  );
}
