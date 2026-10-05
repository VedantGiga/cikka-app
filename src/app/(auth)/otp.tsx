import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthOtpScreen from '../../screens/AuthOtpScreen';
import { useAuth } from '../../context/AuthContext';

export default function OtpRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { verifyOtp } = useAuth();

  const isSignIn = params.isSignIn === 'true';

  const handleVerifyOtp = async (phone: string, otp: string) => {
    try {
      await verifyOtp(phone, otp);
      if (isSignIn) {
        // Existing user: direct access to main dashboard
        router.replace('/(main)/(tabs)/home');
      } else {
        // New user: verify details via PAN
        router.push('/(auth)/pan');
      }
    } catch (err: any) {
      alert(err.message || 'OTP verification failed. Please try again.');
    }
  };

  return (
    <AuthOtpScreen
      data={params}
      onNavigate={(screen, data) => {
        if (screen === 'auth-pan') {
          handleVerifyOtp(data?.phone || '', data?.otp || '');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
