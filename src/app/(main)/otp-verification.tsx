import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import OtpVerificationScreen from '../../screens/OtpVerificationScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function OtpVerificationScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = OtpVerificationScreen as any;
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
