import React from 'react';
import { useRouter } from 'expo-router';
import AuthMobileScreen from '../../screens/AuthMobileScreen';
import { useAuth } from '../../context/AuthContext';

export default function MobileRoute() {
  const router = useRouter();
  const { sendOtp } = useAuth();
  const [loading, setLoading] = React.useState(false);

  const handleSendOtp = async (phone: string) => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await sendOtp(phone);
      const devOtp = res?.devOtp || '';

      router.push({
        pathname: '/(auth)/otp',
        params: { phone, devOtp },
      });
    } catch (err: any) {
      alert(err.message || 'Failed to send OTP. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthMobileScreen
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
