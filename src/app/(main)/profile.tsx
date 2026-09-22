import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ProfileScreen from '../../screens/ProfileScreen';

export default function ProfileScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = ProfileScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (screen === 'auth') {
          router.replace('/(auth)' as any);
        } else if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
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
