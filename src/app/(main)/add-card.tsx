import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import AddCardScreen from '../../screens/AddCardScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function AddCardScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const from = typeof params.from === 'string' ? params.from : 'pay';

  const handleBack = useCallback(() => {
    if (from === 'pay') {
      setGlobalLastActiveTab('pay');
    }
    if (router.canGoBack()) {
      router.back();
    } else if (from === 'pay') {
      router.replace('/(main)/(tabs)/pay' as any);
    } else {
      router.replace('/(main)/(tabs)/home' as any);
    }
  }, [from, router]);

  const handleNavigate = useCallback(
    (screen: string, data?: any) => {
      if (screen === 'pay') {
        setGlobalLastActiveTab('pay', data);
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(main)/(tabs)/pay' as any);
        }
        return;
      }
      if (screen === 'home') {
        setGlobalLastActiveTab('home', data);
        router.replace('/(main)/(tabs)/home' as any);
        return;
      }
      router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
    },
    [router]
  );

  return (
    <AddCardScreen
      onBack={handleBack}
      onNavigate={handleNavigate}
    />
  );
}

