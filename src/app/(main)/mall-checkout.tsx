import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import MallCheckoutScreen from '../../screens/MallCheckoutScreen';
import { goBackOrToTab, exitFlowToMainTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function MallCheckoutScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallCheckoutScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        // Rewards from the post-order flow: go straight there, no flash of the screens below.
        if (screen === 'rewards') {
          exitFlowToMainTab(router, 'rewards', data);
          return;
        }
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'mall');
      }}
      data={params}
    />
  );
}
