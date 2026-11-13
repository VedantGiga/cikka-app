import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import SupportConciergeScreen from '../../screens/SupportConciergeScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function SupportConciergeRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const fallbackTab = normalizeMainTab(params?.from) || 'profile';

  return (
    <SupportConciergeScreen
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => goBackOrToTab(router, fallbackTab)}
      data={params}
    />
  );
}

