import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import PaymentProcessingScreen from '../../screens/PaymentProcessingScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { handleMainNavigate, navigateToMainTab } from '../../utils/mainNavigation';

export default function PaymentProcessingScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = PaymentProcessingScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        const origin = normalizeMainTab(params?.from) || 'pay';
        navigateToMainTab(router, origin);
      }}
      data={params}
    />
  );
}
