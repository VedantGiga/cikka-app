import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import HelpSupportScreen from '../../screens/HelpSupportScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function HelpSupportScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = HelpSupportScreen as any;
  const fallbackTab = normalizeMainTab(params?.from) || 'home';
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => goBackOrToTab(router, fallbackTab)}
      onClose={() => goBackOrToTab(router, fallbackTab)}
      data={params}
    />
  );
}
