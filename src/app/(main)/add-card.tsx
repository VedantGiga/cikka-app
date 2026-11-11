import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import AddCardScreen from '../../screens/AddCardScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function AddCardScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = AddCardScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => goBackOrToTab(router, 'pay')}
      data={params}
    />
  );
}
