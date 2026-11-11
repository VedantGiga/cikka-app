import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import ScheduleOptionsScreen from '../../screens/ScheduleOptionsScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function ScheduleOptionsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = ScheduleOptionsScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        const origin = normalizeMainTab(params?.from) || 'pay';
        goBackOrToTab(router, origin);
      }}
      data={params}
    />
  );
}
