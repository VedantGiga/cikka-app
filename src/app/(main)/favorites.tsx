import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MallCategoryScreen from '../../screens/MallCategoryScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function FavoritesScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallCategoryScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        setGlobalLastActiveTab('mall');
        router.replace('/(main)/(tabs)/mall' as any);
      }}
      data={{ category: 'wishlist', ...params }}
    />
  );
}
