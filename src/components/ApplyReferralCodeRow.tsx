import { apiRequest, isApiError } from '@/api/client';
import { getProfileCompletion } from '@/api/profileCompletion';
import { deviceIdHeaders } from '@/utils/deviceId';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

/** Map POST /referral/apply answers to a message the buyer can act on. */
const describeApplyError = (err: unknown): { message: string; hide: boolean } => {
  if (isApiError(err)) {
    const status = String(err.body?.status || err.code || '').toUpperCase();
    if (err.status === 429 || status === 'RATE_LIMITED') {
      return { message: 'Too many attempts. Please try again in a little while.', hide: false };
    }
    if (err.status === 409) {
      if (status === 'ALREADY_REFERRED') return { message: 'A referral code is already applied to your account.', hide: true };
      return { message: 'Referral codes can only be added by new members before a first bill payment or order.', hide: true };
    }
    if (err.status === 400) {
      // Uniform answer: the server never says why a code failed
      return { message: 'This referral code cannot be applied. Please check it and try again.', hide: false };
    }
    if (err.status === 401) return { message: 'Please sign in again to continue.', hide: false };
  }
  return { message: 'Could not apply the code. Please check your connection and try again.', hide: false };
};

/**
 * "Have a referral code?" for brand-new members. There is no eligibility field in the API, so it
 * is shown only while the profile is incomplete (the server gate also needs no payments/orders)
 * and is hidden for good once the server answers APPLIED, ALREADY_REFERRED or NOT_ELIGIBLE.
 */
export const ApplyReferralCodeRow: React.FC<{ ownCode?: string }> = ({ ownCode }) => {
  const [eligible, setEligible] = useState(false);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    getProfileCompletion()
      .then((p) => { if (alive) setEligible(!p.profileComplete); })
      .catch(() => { });
    return () => { alive = false; };
  }, []);

  if (!eligible) return null;
  if (done) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.ok}>Referral code applied. Your friend earns rewards once you complete your profile and make a first bill payment or order.</Text>
      </View>
    );
  }

  const submit = async () => {
    const value = code.trim().toUpperCase();
    if (!value || busy) return;
    if (ownCode && value === ownCode.toUpperCase()) {
      setMessage('You cannot use your own referral code.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await apiRequest('/referral/apply', {
        method: 'POST',
        headers: await deviceIdHeaders(),
        body: JSON.stringify({ code: value }),
      });
      setDone(true);
    } catch (err) {
      const { message: m, hide } = describeApplyError(err);
      setMessage(m);
      if (hide) setEligible(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      {!open ? (
        <TouchableOpacity onPress={() => setOpen(true)} activeOpacity={0.8}>
          <Text style={styles.link}>Have a referral code?</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            value={code}
            onChangeText={(t) => setCode(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
            placeholder="Enter referral code"
            placeholderTextColor="#71717a"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={20}
          />
          <TouchableOpacity style={[styles.btn, (!code.trim() || busy) && { opacity: 0.5 }]} onPress={submit} disabled={!code.trim() || busy}>
            {busy ? <ActivityIndicator color="#0f172a" /> : <Text style={styles.btnText}>Apply</Text>}
          </TouchableOpacity>
        </View>
      )}
      {message ? <Text style={styles.err}>{message}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#17171a',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    gap: 6,
  },
  link: { color: '#a5b4fc', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#212124', color: '#fafafa', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, letterSpacing: 1 },
  btn: { backgroundColor: '#fafafa', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11, minWidth: 74, alignItems: 'center' },
  btnText: { color: '#0f172a', fontWeight: '700', fontSize: 14 },
  err: { color: '#f87171', fontSize: 12.5, lineHeight: 17 },
  ok: { color: '#34d399', fontSize: 12.5, lineHeight: 17, textAlign: 'center' },
});
