import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import RewardCheckoutScreen from '../../screens/RewardCheckoutScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function RewardCheckoutScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = RewardCheckoutScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'rewards');
      }}
      data={params}
    />
  );
}
