import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import UpiProcessingScreen from '../../screens/UpiProcessingScreen';

export default function UpiProcessingScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = UpiProcessingScreen as any;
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
