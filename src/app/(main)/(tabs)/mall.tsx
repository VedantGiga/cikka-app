import { useRouter } from 'expo-router';
import React from 'react';
import MallScreen from '../../../screens/MallScreen';

export default function MallRoute({
  onSelectTab,
  isActive = true,
}: {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
}) {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'cart':
      case 'mall-cart':
        router.push('/(main)/cart' as any);
        break;
      case 'favorites':
      case 'favourites':
      case 'wishlist':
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
