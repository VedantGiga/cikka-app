import React, { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import CartScreen from '../../screens/CartScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function CartScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string }>();
  const ScreenComponent = CartScreen as any;

  const handleBack = () => {
    setGlobalLastActiveTab('mall');
    router.replace({ pathname: '/(main)/(tabs)/mall', params: { tab: 'mall' } } as any);
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          router.replace({ pathname: ('/(main)/(tabs)/' + screen) as any, params: { tab: screen } });
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={handleBack}
      data={params}
    />
  );
}
