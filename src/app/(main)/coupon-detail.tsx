import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import CouponDetailScreen from '../../screens/CouponDetailScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function CouponDetailScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = CouponDetailScreen as any;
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
