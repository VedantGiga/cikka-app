import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import NotificationsScreen from '../../screens/NotificationsScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function NotificationsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = NotificationsScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        setGlobalLastActiveTab('home');
        router.replace('/(main)/(tabs)/home' as any);
      }}
      data={params}
    />
  );
}
