import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import ProfileScreen from '../../screens/ProfileScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function ProfileScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const ScreenComponent = ProfileScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data, {
          extraParams: { from: 'profile' },
        });
      }}
      onBack={() => {
        goBackOrToTab(router, 'home');
      }}
      data={params}
    />
  );
}
