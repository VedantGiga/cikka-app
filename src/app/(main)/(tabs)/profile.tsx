import React from 'react';
import { useRouter } from 'expo-router';
import ProfileScreen from '../../../screens/ProfileScreen';

export default function ProfileRoute() {
  const router = useRouter();
  return (
    <ProfileScreen
      onNavigate={(screen) => {
        switch (screen) {
          case 'pay': router.push('/(main)/(tabs)/pay'); break;
          case 'wallet': router.push('/(main)/wallet'); break;
          case 'notifications': router.push('/(main)/notifications'); break;
          case 'help-support': router.push('/(main)/help-support'); break;
          default: break;
        }
      }}
      onBack={() => router.back()}
    />
  );
}
