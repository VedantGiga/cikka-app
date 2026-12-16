import CompleteProfileScreen from '@/screens/CompleteProfileScreen';
import { goBackOrToTab, handleMainNavigate } from '@/utils/mainNavigation';
import { useRouter } from 'expo-router';
import React from 'react';

export default function CompleteProfileRoute() {
  const router = useRouter();
  return (
    <CompleteProfileScreen
      onNavigate={(screen, data) => handleMainNavigate(router, screen, data)}
      onBack={() => goBackOrToTab(router, 'profile')}
    />
  );
}
