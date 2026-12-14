import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import MallOrderPlacedScreen from '../../screens/MallOrderPlacedScreen';
import { exitFlowToMainTab, handleMainNavigate, navigateToMainTab } from '../../utils/mainNavigation';

export default function MallOrderPlacedScreenRoute() {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams();
  const ScreenComponent = MallOrderPlacedScreen as any;

  const isTopRoute =
    Array.isArray(segments) && segments[segments.length - 1] === 'mall-order-placed';

  const handleBack = useCallback(() => {
    navigateToMainTab(router, 'mall');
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
        // Rewards from the post-order flow: go straight there, no flash of the screens below.
        if (screen === 'rewards') {
          exitFlowToMainTab(router, 'rewards', data);
          return;
        }
        handleMainNavigate(router, screen, data);
      }}
      onBack={handleBack}
      data={params}
    />
  );
}
