import React from 'react';
import { useRouter } from 'expo-router';
import AuthMobileScreen from '../../screens/AuthMobileScreen';
import { useAuth } from '../../context/AuthContext';

export default function MobileRoute() {
  const router = useRouter();
  const { sendOtp } = useAuth();

  const handleSendOtp = async (phone: string) => {
    try {
      const res = await sendOtp(phone);
      // Auto-populate devOtp helper if returned in dev mode
      const devOtp = res?.devOtp || '';
      
      router.push({
        pathname: '/(auth)/otp',
        params: { phone, devOtp },
      });
    } catch (err: any) {
      alert(err.message || 'Failed to send OTP. Please check backend connection.');
    }
  };

  return (
    <AuthMobileScreen
      onNavigate={(screen, data) => {
        if (screen === 'auth-otp') {
          handleSendOtp(data?.phone || '');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
