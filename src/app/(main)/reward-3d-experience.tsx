import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import Reward3DExperienceScreen from '../../screens/Reward3DExperienceScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function Reward3DExperienceScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ScreenComponent = Reward3DExperienceScreen as any;
  return (
    <ScreenComponent
      onNavigate={(screen: string, data: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'rewards');
      }}
      data={params}
    />
  );
}
