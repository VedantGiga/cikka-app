import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import CiRewardsLedgerScreen from '../../screens/CiRewardsLedgerScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function CiRewardsLedgerRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <CiRewardsLedgerScreen
      onNavigate={(screen: string, data: any) => {
        if (['home', 'pay', 'mall', 'rewards'].indexOf(screen) !== -1) {
          setGlobalLastActiveTab(screen);
          if (data && Object.keys(data).length > 0) {
            router.replace({ pathname: ('/(main)/(tabs)/' + screen) as any, params: data } as any);
          } else {
            router.replace(('/(main)/(tabs)/' + screen) as any);
          }
        } else {
          router.push({ pathname: ('/(main)/' + screen) as any, params: data } as any);
        }
      }}
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(main)/profile' as any);
        }
      }}
    />
  );
}
