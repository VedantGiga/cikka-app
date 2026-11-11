import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import PaymentSuccessScreen from '../../screens/PaymentSuccessScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { handleMainNavigate, navigateToMainTab } from '../../utils/mainNavigation';

export default function PaymentSuccessScreenRoute() {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams();
  const ScreenComponent = PaymentSuccessScreen as any;

  const isTopRoute =
    Array.isArray(segments) && segments[segments.length - 1] === 'payment-success';

  const handleBack = useCallback(() => {
    const origin = normalizeMainTab(params?.from) || 'pay';
    navigateToMainTab(router, origin);
    return true;
  }, [params?.from, router]);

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
