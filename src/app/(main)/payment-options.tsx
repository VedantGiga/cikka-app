import React, { useEffect, useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import PaymentOptionsScreen from '../../screens/PaymentOptionsScreen';
import { getGlobalLastActiveTab, setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function PaymentOptionsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; [key: string]: any }>();
  const ScreenComponent = PaymentOptionsScreen as any;

  const handleBack = useCallback(() => {
    const fromParam = params?.from;
    const origin = (fromParam === 'pay' || fromParam === 'home' || fromParam === 'mall' || fromParam === 'rewards')
      ? fromParam
      : (getGlobalLastActiveTab() === 'pay' ? 'pay' : 'home');
    setGlobalLastActiveTab(origin);
    router.replace({ pathname: `/(main)/(tabs)/${origin}`, params: { tab: origin } } as any);
    return true;
  }, [params?.from, router]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => backHandler.remove();
  }, [handleBack]);

  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace({ pathname: ('/(main)/(tabs)/' + screen) as any, params: { tab: screen } } as any);
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={handleBack}
      data={params}
    />
  );
}
