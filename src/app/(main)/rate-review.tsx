import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import RateReviewScreen from '../../screens/RateReviewScreen';
import { handleMainNavigate } from '../../utils/mainNavigation';

export default function RateReviewScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = RateReviewScreen as any;

  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(main)/(tabs)/profile' as any);
        }
      }}
      data={params}
    />
  );
}

