import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AuthMobileScreen from '../../screens/AuthMobileScreen';
import { useAuth } from '../../context/AuthContext';

export default function MobileRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { sendOtp } = useAuth();
  const [loading, setLoading] = React.useState(false);

  const handleSendOtp = async (phone: string, isSignIn?: boolean) => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await sendOtp(phone);
      const devOtp = res?.devOtp || '';
      const isExisting = Boolean(res?.isExistingUser || isSignIn || params.isSignIn === 'true');

      router.push({
        pathname: '/(auth)/otp',
        params: { phone, devOtp, isSignIn: isExisting ? 'true' : 'false' },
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
          handleSendOtp(data?.phone || '', data?.isSignIn);
        }
      }}
      onBack={() => router.back()}
    />
  );
}
