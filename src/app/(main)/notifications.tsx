import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import NotificationsScreen from '../../screens/NotificationsScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function NotificationsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = NotificationsScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'home');
      }}
      data={params}
    />
  );
}
