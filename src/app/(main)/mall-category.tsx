import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import MallCategoryScreen from '../../screens/MallCategoryScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function MallCategoryScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallCategoryScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        const fallbackTab = normalizeMainTab(params?.from) || 'mall';
        goBackOrToTab(router, fallbackTab);
      }}
      data={params}
    />
  );
}
