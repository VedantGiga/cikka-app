import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import RatingsReviewsScreen from '../../screens/RatingsReviewsScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function RatingsReviewsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = RatingsReviewsScreen as any;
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
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(main)/mall-product' as any);
        }
      }}
      data={params}
    />
  );
}
