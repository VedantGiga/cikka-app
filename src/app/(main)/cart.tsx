import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import CartScreen from '../../screens/CartScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function CartScreenRoute() {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams<{ from?: string }>();
  const ScreenComponent = CartScreen as any;

  const isTopRoute = Array.isArray(segments) && segments[segments.length - 1] === 'cart';

  const handleBack = useCallback(() => {
    goBackOrToTab(router, 'mall');
  }, [router]);

  useEffect(() => {
    if (!isTopRoute) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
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
