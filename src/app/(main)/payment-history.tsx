import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import PaymentHistoryScreen from '../../screens/PaymentHistoryScreen';
import { getGlobalLastActiveTab, normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function PaymentHistoryRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = PaymentHistoryScreen as any;

  const handleBack = () => {
    const fallbackTab = normalizeMainTab(params?.from) || getGlobalLastActiveTab() || 'home';
    goBackOrToTab(router, fallbackTab);
  };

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
