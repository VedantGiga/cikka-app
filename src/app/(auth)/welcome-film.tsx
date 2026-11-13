import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthWelcomeFilmScreen from '../../screens/AuthWelcomeFilmScreen';
import { setWelcomeEntrance } from '../../utils/activeTabState';

export default function WelcomeFilmRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const handleComplete = () => {
    setWelcomeEntrance(true);
    router.replace({
      pathname: '/(main)/(tabs)/home',
      params: { fromWelcome: 'true' },
    } as any);
  };

  return <AuthWelcomeFilmScreen onComplete={handleComplete} data={params} />;
}

