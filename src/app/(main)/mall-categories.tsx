import { useRouter } from 'expo-router';
import React from 'react';
import MallCategoriesScreen from '../../screens/MallCategoriesScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function MallCategoriesScreenRoute() {
  const router = useRouter();
  return (
    <MallCategoriesScreen
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => goBackOrToTab(router, 'mall')}
    />
  );
}
