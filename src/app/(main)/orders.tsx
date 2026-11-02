import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import OrdersScreen from '../../screens/OrdersScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function OrdersScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = OrdersScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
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
        setGlobalLastActiveTab('mall');
        router.back();
      }}
      data={params}
    />
  );
}
