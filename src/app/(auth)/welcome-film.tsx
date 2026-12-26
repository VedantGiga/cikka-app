import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { setWelcomeEntrance } from '../../utils/activeTabState';

export default function WelcomeFilmRoute() {
  const router = useRouter();

  useEffect(() => {
    setWelcomeEntrance(true);
    router.replace({
      pathname: '/(main)/(tabs)/home',
      params: { fromWelcome: 'true' },
    } as any);
  }, [router]);

  return <View style={{ flex: 1, backgroundColor: '#09090B' }} />;
}

