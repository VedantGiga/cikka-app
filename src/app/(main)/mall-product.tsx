import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MallProductScreen from '../../screens/MallProductScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function MallProductScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallProductScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace({ pathname: ('/(main)/(tabs)/' + screen) as any, params: { tab: screen } });
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        if (params?.fromCategory || params?.from === 'category') {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace({ pathname: '/(main)/mall-category', params: { category: params?.fromCategory || 'Fashion' } } as any);
          }
        } else {
          // ALWAYS return to Mall tab as requested
          setGlobalLastActiveTab('mall');
          router.replace({ pathname: '/(main)/(tabs)/mall', params: { tab: 'mall' } } as any);
        }
      }}
      data={params}
    />
  );
}
