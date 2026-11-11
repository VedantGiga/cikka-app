import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import WalletScreen from '../../screens/WalletScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function WalletScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = WalletScreen as any;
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
