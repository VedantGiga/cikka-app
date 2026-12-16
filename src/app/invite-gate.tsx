import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { sanitizeInviteCode, savePendingInviteCode } from '@/utils/deepLinks';

/**
 * Every referral invite link (cikka.club/invite-CODE, cold or warm start) lands here first.
 * - Not logged in → keep the code and open sign-up (mobile number screen, code pre-filled).
 * - Already logged in → referral rewards are for new users only → "offer not applicable" screen.
 *   The code is NOT saved, so it can't leak into a later sign-up on this phone.
 */
export default function InviteGateScreen() {
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { token, isLoading } = useAuth();
  const routedRef = useRef(false);

  useEffect(() => {
    if (isLoading || routedRef.current) return;
    routedRef.current = true;
    (async () => {
      if (token) {
        router.replace('/offer-not-applicable' as any);
        return;
      }
      const clean = sanitizeInviteCode(String(code || ''));
      if (clean) await savePendingInviteCode(clean);
      router.replace('/(auth)/mobile' as any);
    })();
  }, [isLoading, token, code, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color="#7c3aed" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#09090B' },
});
