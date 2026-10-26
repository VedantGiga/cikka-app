import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MallCheckoutScreen from '../../screens/MallCheckoutScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function MallCheckoutScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallCheckoutScreen as any;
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
        setGlobalLastActiveTab('mall');
        router.back();
      }}
      data={params}
    />
  );
}
