import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import SavedCardsScreen from '../../screens/SavedCardsScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function SavedCardsScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = SavedCardsScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'pay');
      }}
      data={params}
    />
  );
}
