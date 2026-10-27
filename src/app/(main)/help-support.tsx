import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import HelpSupportScreen from '../../screens/HelpSupportScreen';
import { setGlobalLastActiveTab } from '../../utils/activeTabState';

export default function HelpSupportScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = HelpSupportScreen as any;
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
      onBack={() => router.back()}
      onClose={() => router.back()}
      data={params}
    />
  );
}
