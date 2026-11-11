import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import RewardOrderPlacedScreen from '../../screens/RewardOrderPlacedScreen';
import { handleMainNavigate, navigateToMainTab } from '../../utils/mainNavigation';

export default function RewardOrderPlacedScreenRoute() {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams();
  const ScreenComponent = RewardOrderPlacedScreen as any;

  const isTopRoute =
    Array.isArray(segments) && segments[segments.length - 1] === 'reward-order-placed';

  const handleBack = useCallback(() => {
    navigateToMainTab(router, 'rewards');
    return true;
  }, [router]);

  useEffect(() => {
    if (!isTopRoute) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [isTopRoute, handleBack]);

  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={handleBack}
      data={params}
    />
  );
}
