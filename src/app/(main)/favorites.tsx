import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import MallCategoryScreen from '../../screens/MallCategoryScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function FavoritesScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallCategoryScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'mall');
      }}
      data={{ category: 'wishlist', ...params }}
    />
  );
}
