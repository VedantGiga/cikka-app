import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import MallProductScreen from '../../screens/MallProductScreen';
import { handleMainNavigate, navigateToMainTab } from '../../utils/mainNavigation';

export default function MallProductScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallProductScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else if (params?.fromCategory || params?.from === 'category') {
          router.replace({ pathname: '/(main)/mall-category', params: { category: params?.fromCategory || 'Fashion' } } as any);
        } else {
          navigateToMainTab(router, 'mall');
        }
      }}
      data={params}
    />
  );
}
