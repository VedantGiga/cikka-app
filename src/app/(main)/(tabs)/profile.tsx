import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import ProfileScreen from '../../../screens/ProfileScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';
import { handleMainNavigate, navigateToMainTab } from '../../../utils/mainNavigation';

export default function ProfileRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    setGlobalLastActiveTab('profile');
  }, []);
  return (
    <ProfileScreen
      data={params}
      onNavigate={(screen, data) => {
        handleMainNavigate(router, screen, data, {
          extraParams: { from: 'profile' },
        });
      }}
      onBack={() => {
        navigateToMainTab(router, 'home');
      }}
    />
  );
}
