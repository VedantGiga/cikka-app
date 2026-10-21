import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import AuthMobileScreen from '../../screens/AuthMobileScreen';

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
      const explicitSignIn = Boolean(isSignIn || params.isSignIn === 'true');
      const isVerified = Boolean(res?.isVerified);
      const isExistingUser = Boolean(res?.isExistingUser);

      router.push({
        pathname: '/(auth)/otp',
        params: {
          phone,
          ...(devOtp ? { devOtp } : {}),
          isSignIn: explicitSignIn ? 'true' : 'false',
          isVerified: isVerified ? 'true' : 'false',
          isExistingUser: isExistingUser ? 'true' : 'false',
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
          handleSendOtp(data?.phone || '', data?.isSignIn);
        }
      }}
      onBack={() => router.back()}
    />
  );
}
