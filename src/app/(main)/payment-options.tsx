import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import PaymentOptionsScreen from '../../screens/PaymentOptionsScreen';
import { getGlobalLastActiveTab, normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function PaymentOptionsScreenRoute() {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams<{ from?: string;[key: string]: any }>();
  const ScreenComponent = PaymentOptionsScreen as any;

  const isTopRoute =
    Array.isArray(segments) && segments[segments.length - 1] === 'payment-options';

  const handleBack = useCallback(() => {
    const fallbackOrigin =
      normalizeMainTab(params?.from) || getGlobalLastActiveTab() || 'home';
    goBackOrToTab(router, fallbackOrigin);
    return true;
  }, [params?.from, router]);

  useEffect(() => {
    if (!isTopRoute) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => backHandler.remove();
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
