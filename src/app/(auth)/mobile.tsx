import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import AuthMobileScreen from '../../screens/AuthMobileScreen';

export default function MobileRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { sendOtp } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (phone: string) => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await sendOtp(phone);
      const devOtp = res?.devOtp || '';

      router.push({
        pathname: '/(auth)/otp',
        params: {
          phone,
          devOtp,
        },
      });
    } catch (err: any) {
      alert(err.message || 'Failed to send OTP. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthMobileScreen
      data={params}
      loading={loading}
      onNavigate={(screen, data) => {
        if (screen === 'auth-otp') {
          handleSendOtp(data?.phone || '');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
