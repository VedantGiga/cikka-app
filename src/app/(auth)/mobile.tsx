import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import AuthMobileScreen from '../../screens/AuthMobileScreen';

import { runTryAsync } from '@/utils/tryFlow';
export default function MobileRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { sendOtp } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (phone: string) => {
    if (loading) return;
    return await runTryAsync(async () => {
      setLoading(true);
      const res = await sendOtp(phone);
      const devOtp = res?.devOtp || '';

      router.push({
        pathname: '/(auth)/otp',
        params: {
          phone,
          devOtp,
          // Alternate-number login: the OTP goes to the account's registered (main) number.
          ...((res as any)?.viaAlternate && (res as any)?.otpSentTo ? { otpSentTo: String((res as any).otpSentTo) } : {}),
        },
      });
    }, async (err: any) => {
      alert(err.message || 'Failed to send OTP. Please check backend connection.');
    }, async () => {
      setLoading(false);
    });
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
