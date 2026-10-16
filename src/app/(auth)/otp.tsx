import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthOtpScreen from '../../screens/AuthOtpScreen';
import { useAuth } from '../../context/AuthContext';

export default function OtpRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { verifyOtp } = useAuth();
  const [loading, setLoading] = React.useState(false);

  const isSignIn = params.isSignIn === 'true';

  const handleVerifyOtp = async (phone: string, otp: string) => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await verifyOtp(phone, otp);
      const isExisting = isSignIn || res?.isExistingUser || Boolean(res?.user?.name);
      if (isExisting) {
        // Existing user: direct access to main dashboard
        router.replace('/(main)/(tabs)/home');
      } else {
        // New user: verify details via PAN
        router.push('/(auth)/pan');
      }
    } catch (err: any) {
      alert(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthOtpScreen
      data={params}
      loading={loading}
      onNavigate={(screen, data) => {
        if (screen === 'auth-pan') {
          handleVerifyOtp(data?.phone || '', data?.otp || '');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
