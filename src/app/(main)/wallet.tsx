import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import WalletScreen from '../../screens/WalletScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function WalletScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = WalletScreen as any;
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
