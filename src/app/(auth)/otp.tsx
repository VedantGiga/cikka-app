import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSecurity } from '../../context/SecurityContext';
import AuthOtpScreen from '../../screens/AuthOtpScreen';

export default function OtpRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { verifyOtp } = useAuth();
  const { hasSecurityConfigured } = useSecurity();
  const [loading, setLoading] = React.useState(false);

  const isSignIn = params.isSignIn === 'true';

  const handleVerifyOtp = async (phone: string, otp: string) => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await verifyOtp(phone, otp);
      const isVerified = Boolean(
        res?.isVerified ||
        (res?.user?.panVerified && res?.user?.name && res.user.name !== 'DEV BYPASS USER')
      );

      // Explicit Sign In for existing verified user: directly log into account
      if (isSignIn && isVerified) {
        if (!hasSecurityConfigured) {
          router.replace('/(auth)/security-choice' as any);
        } else {
          router.replace('/(main)/(tabs)/home');
        }
      } else {
        // Onboarding journey: proceed to PAN card verification, then Add First Card, then Security & Welcome
        router.push({
          pathname: '/(auth)/pan',
          params: { phone },
        });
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
