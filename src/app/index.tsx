import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import SplashScreen from '../screens/SplashScreen';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const router = useRouter();
  const { token, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (token) {
        // Auto-login: Redirect directly to home dashboard if token exists
        router.replace('/(main)/(tabs)/home');
      } else {
        // First-time or logged-out: Redirect to onboarding after 2.5s splash
        const timer = setTimeout(() => {
          router.replace('/(auth)/onboarding');
        }, 2500);
        return () => clearTimeout(timer);
      }
    }
  }, [isLoading, token]);

  return <SplashScreen />;
}
