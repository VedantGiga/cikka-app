import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import BbpsServiceScreen from '../../screens/BbpsServiceScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function BookCylinderRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <BbpsServiceScreen
      category="Book Cylinder"
      title="Book Cylinder"
      onNavigate={(screen: string, data?: any) => {
        if (['home', 'pay', 'mall', 'rewards', 'profile'].includes(screen)) {
          setGlobalLastActiveTab(screen);
          router.replace(`/(main)/(tabs)/${screen}` as any);
        } else {
          router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
        }
      }}
      onBack={() => {
        setGlobalLastActiveTab('pay');
        router.back();
      }}
      data={params}
    />
  );
}

