import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import PaymentHistoryScreen from '../../screens/PaymentHistoryScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function PaymentHistoryRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = PaymentHistoryScreen as any;

  const handleBack = () => {
    const from = params?.from;
    if (from === 'profile') {
      router.replace('/(main)/profile' as any);
    } else if (from === 'pay') {
      setGlobalLastActiveTab('pay');
      router.replace('/(main)/(tabs)/pay' as any);
    } else if (from === 'home') {
      setGlobalLastActiveTab('home');
      router.replace('/(main)/(tabs)/home' as any);
    } else if (from === 'mall') {
      setGlobalLastActiveTab('mall');
      router.replace('/(main)/(tabs)/mall' as any);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/profile' as any);
    }
  };

  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards', 'profile'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace(('/(main)/(tabs)/' + screen) as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={handleBack}
      data={params}
    />
  );
}
