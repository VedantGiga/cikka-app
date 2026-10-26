import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MallOrderPlacedScreen from '../../screens/MallOrderPlacedScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function MallOrderPlacedScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallOrderPlacedScreen as any;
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
