import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MallProductScreen from '../../screens/MallProductScreen';

export default function MallProductScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = MallProductScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        router.replace({ pathname: '/(main)/mall-category', params: { category: 'Fashion' } } as any);
      }}
      data={params}
    />
  );
}
