import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ProfileScreen from '../../screens/ProfileScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function ProfileScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  React.useEffect(() => {
    setGlobalLastActiveTab('profile');
  }, []);

  const ScreenComponent = ProfileScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (screen === 'auth') {
          router.replace('/(auth)' as any);
        } else if (screen === 'payment-history' || screen === 'history') {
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
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(main)/(tabs)/home' as any);
        }
      }}
      data={params}
    />
  );
}
