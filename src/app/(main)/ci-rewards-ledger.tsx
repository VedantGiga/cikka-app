import { useRouter } from 'expo-router';
import React from 'react';
import CiRewardsLedgerScreen from '../../screens/CiRewardsLedgerScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function CiRewardsLedgerRoute() {
  const router = useRouter();

  return (
    <CiRewardsLedgerScreen
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'profile');
      }}
    />
  );
}
