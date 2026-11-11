import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import OrdersScreen from '../../screens/OrdersScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function OrdersScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = OrdersScreen as any;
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
