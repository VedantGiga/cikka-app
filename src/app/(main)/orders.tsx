import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import OrdersScreen from '../../screens/OrdersScreen';

export default function OrdersScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = OrdersScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => router.back()}
      data={params}
    />
  );
}
