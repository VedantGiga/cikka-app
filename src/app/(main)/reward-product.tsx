import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import RewardProductScreen from '../../screens/RewardProductScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function RewardProductScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = RewardProductScreen as any;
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
