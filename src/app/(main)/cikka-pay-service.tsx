import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import BbpsServiceScreen from '../../screens/BbpsServiceScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function CikkaPayServiceRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; title?: string }>();
  const category = (params.category as string) || 'Electricity';
  const title = (params.title as string) || category;

  return (
    <BbpsServiceScreen
      category={category}
      title={title}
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

