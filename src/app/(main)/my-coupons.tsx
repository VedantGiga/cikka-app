import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MyCouponsScreen from '../../screens/MyCouponsScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function MyCouponsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <MyCouponsScreen
      onNavigate={(screen: string, data?: any) => {
        if (['home', 'pay', 'mall', 'rewards', 'profile'].includes(screen)) {
          setGlobalLastActiveTab(screen);
          if (data && Object.keys(data).length > 0) {
            router.replace({ pathname: ('/(main)/(tabs)/' + screen) as any, params: data } as any);
          } else {
            router.replace(('/(main)/(tabs)/' + screen) as any);
          }
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        router.back();
      }}
      data={params}
    />
  );
}

