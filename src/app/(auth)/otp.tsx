import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useSecurity } from '../../context/SecurityContext';
import AuthOtpScreen from '../../screens/AuthOtpScreen';

import { runTryAsync } from '@/utils/tryFlow';
export default function OtpRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { verifyOtp } = useAuth();
  const { hasSecurityConfigured } = useSecurity();
  const [loading, setLoading] = React.useState(false);

  const phoneParam = typeof params.phone === 'string' ? params.phone : '';

  const handleVerifyOtp = async (phone: string, otp: string) => {
    if (loading) return;
    return await runTryAsync(async () => {
      setLoading(true);
      const res = await verifyOtp(phone, otp);

      // Referral feedback (existing users are routed to the "offer not applicable" screen separately).
      if (res?.referralStatus === 'APPLIED') {
        Alert.alert(
          'Referral applied 🎉',
          'Complete your profile (email, address & alternate number) to get ₹50 cashback + 300 CI Points.',
        );
      } else if (res?.referralStatus === 'INVALID') {
        Alert.alert(
          'Referral code not found',
          "We couldn't find that referral code, so you'll continue without it.",
        );
      }

      // Single source of truth: the server's onboarding step (PAN → mandatory card → done).
      // Works the same whether the user tapped "Sign in" or "Continue" (no warnings either way).
      const step = (res as any)?.onboardingStep || res?.user?.onboardingStep;

      if (step === 'CARD_REQUIRED') {
        // PAN saved earlier, card still missing: resume Mandatory Card Add.
        router.replace({ pathname: '/(auth)/first-card', params: { phone } } as any);
        return;
      }

      if (step === 'DONE') {
        // Returning user with complete account: go directly to app
        if (!hasSecurityConfigured) {
          router.replace('/(auth)/security-choice' as any);
        } else {
          router.replace('/(main)/(tabs)/home');
        }
      } else {
        // New or unverified user: guide through the onboarding journey
        // Step 1: PAN Card Verification
        // Step 2: Add First Card
        // Step 3: Card Added Celebration Splash
        // Step 4: Security Setup (Device Lock or Cikka 6-digit PIN)
        // Step 5: Cinematic Welcome Film
        // Step 6: Home Screen
        router.push({
          pathname: '/(auth)/pan',
          params: { phone },
        });
      }
    }, async (err: any) => {
      alert(err.message || 'OTP verification failed. Please try again.');
    }, async () => {
      setLoading(false);
    });
  };

  return (
    <AuthOtpScreen
      data={params}
      loading={loading}
      onNavigate={(screen, data) => {
        if (screen === 'auth-pan') {
          handleVerifyOtp(data?.phone || phoneParam, data?.otp || '');
        }
      }}
      onBack={() => router.back()}
    />
  );
}
