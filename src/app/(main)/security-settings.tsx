import SecurityChoiceScreen from '@/screens/SecurityChoiceScreen';
import { goBackOrToTab } from '@/utils/mainNavigation';
import { useRouter } from 'expo-router';
import React from 'react';

export default function SecuritySettingsRoute() {
  const router = useRouter();

  const handleBack = () => {
    goBackOrToTab(router, 'profile');
  };

  return (
    <SecurityChoiceScreen
      mode="settings"
      onBack={handleBack}
      onSuccess={handleBack}
    />
  );
}

