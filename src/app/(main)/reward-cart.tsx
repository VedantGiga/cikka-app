import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import RewardCartScreen from '../../screens/RewardCartScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function RewardCartScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = RewardCartScreen as any;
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
