import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import MyCouponsScreen from '../../screens/MyCouponsScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function MyCouponsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <MyCouponsScreen
      onNavigate={(screen: string, data?: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'rewards');
      }}
      data={params}
    />
  );
}

