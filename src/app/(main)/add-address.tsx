import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import AddAddressScreen from '../../screens/AddAddressScreen';
import { normalizeMainTab } from '../../utils/activeTabState';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function AddAddressScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = AddAddressScreen as any;
  const fallbackTab = normalizeMainTab(params?.from) || 'profile';

  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, fallbackTab);
      }}
      data={params}
    />
  );
}

