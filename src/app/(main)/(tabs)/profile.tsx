import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import ProfileScreen from '../../../screens/ProfileScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';

export default function ProfileRoute() {
  const router = useRouter();

  useEffect(() => {
    setGlobalLastActiveTab('profile');
  }, []);
  return (
    <ProfileScreen
      onNavigate={(screen, data) => {
        if (screen === 'payment-history' || screen === 'history') {
          router.push({ pathname: '/(main)/payment-history' as any, params: { ...data, from: 'profile' } } as any);
        } else if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: { ...data, from: 'profile' } } as any);
        }
      }}
      onBack={() => {
        setGlobalLastActiveTab('home');
        router.replace('/(main)/(tabs)/home' as any);
      }}
    />
  );
}
