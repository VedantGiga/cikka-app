import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import UpiProcessingScreen from '../../screens/UpiProcessingScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { handleMainNavigate, navigateToMainTab } from '../../utils/mainNavigation';

export default function UpiProcessingScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = UpiProcessingScreen as any;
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
