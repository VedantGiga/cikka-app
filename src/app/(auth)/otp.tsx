import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthOtpScreen from '../../screens/AuthOtpScreen';
import { useAuth } from '../../context/AuthContext';

export default function OtpRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { verifyOtp } = useAuth();

  const handleVerifyOtp = async (phone: string, otp: string) => {
    try {
      await verifyOtp(phone, otp);
      // Navigate to Identity Check screen on success
      router.push('/(auth)/pan');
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
