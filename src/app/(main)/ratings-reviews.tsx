import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import RatingsReviewsScreen from '../../screens/RatingsReviewsScreen';
import { handleMainNavigate } from '../../utils/mainNavigation';

export default function RatingsReviewsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = RatingsReviewsScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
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
