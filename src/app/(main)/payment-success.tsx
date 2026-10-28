import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import PaymentSuccessScreen from '../../screens/PaymentSuccessScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function PaymentSuccessScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = PaymentSuccessScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        const origin = params?.from === 'home' ? 'home' : 'pay';
        setGlobalLastActiveTab(origin);
        router.replace(`/(main)/(tabs)/${origin}` as any);
      }}
      data={params}
    />
  );
}
