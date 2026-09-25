import '../utils/applyGlobalFont';
import React from 'react';
import { useRouter } from 'expo-router';
import SplashScreen from '../screens/SplashScreen';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const router = useRouter();
  const { token } = useAuth();

  const handleNavigate = (screen: string) => {
    if (screen === 'onboarding') {
      if (token) {
        router.replace('/(main)/(tabs)/home' as any);
      } else {
        router.replace('/(auth)/onboarding');
      }
    }
  };

  return <SplashScreen onNavigate={handleNavigate} />;
}
