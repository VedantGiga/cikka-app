import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import MallCheckoutScreen from '../../screens/MallCheckoutScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function MallCheckoutScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallCheckoutScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'mall');
      }}
      data={params}
    />
  );
}
