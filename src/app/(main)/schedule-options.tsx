import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ScheduleOptionsScreen from '../../screens/ScheduleOptionsScreen';

export default function ScheduleOptionsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = ScheduleOptionsScreen as any;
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
