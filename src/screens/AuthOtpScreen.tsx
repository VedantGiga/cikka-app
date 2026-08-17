import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export interface AuthOtpScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthOtpScreen({ onNavigate, onBack, data }: AuthOtpScreenProps) {
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [timer, setTimer] = useState(30);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Auto-fill devOtp in dev mode
  useEffect(() => {
    if (data?.devOtp) setOtp(String(data.devOtp));
  }, [data]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer(p => p - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const phone = data?.phone || '';
  const maskedPhone = phone.length >= 10
    ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`
    : '+91 ••••• •••••';

  const handleVerify = () => {
    if (otp.length !== 4) {
      setToastMsg('Please enter the 4-digit OTP.');
      setToastVisible(true);
      return;
    }
    onNavigate?.('auth-pan', { phone, otp });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        colors={['#050507', '#050507', 'rgba(124, 58, 237, 0.14)']}
        locations={[0, 0.82, 1.0]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back button */}
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backIcon}>‹</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.title}>Verify Code</Text>
        <Text style={styles.subtitle}>OTP sent to {maskedPhone}</Text>

        {/* Single OTP input centered — matches finalscreen.html */}
        <View style={styles.otpWrap}>
          <TextInput
            style={[styles.otpInput, focused && styles.otpInputFocused]}
            value={otp}
            onChangeText={v => setOtp(v.replace(/[^0-9]/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="••••"
            placeholderTextColor="rgba(255,255,255,0.2)"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
        </View>

        {/* Resend */}
        <View style={styles.resendRow}>
          <Text style={styles.resendText}>Didn't receive it? </Text>
          {timer > 0 ? (
            <Text style={styles.resendTimer}>Resend OTP in {timer}s</Text>
          ) : (
            <TouchableOpacity onPress={() => setTimer(30)}>
              <Text style={styles.resendLink}>Resend OTP</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Verify button */}
        <TouchableOpacity
          style={styles.verifyBtn}
          activeOpacity={0.85}
          onPress={handleVerify}
        >
          <Text style={styles.verifyBtnText}>Verify &amp; Proceed</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Premium Cikka Toast Alert */}
      <CikkaToastAlert
        visible={toastVisible}
        message={toastMsg}
        type="error"
        onDismiss={() => setToastVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scroll: { flexGrow: 1, paddingHorizontal: 26, paddingTop: 56, paddingBottom: 48 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 30 },
  backIcon: { fontSize: 24, color: 'rgba(255,255,255,0.6)', lineHeight: 24 },
  backText: { fontSize: 15, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  title: {
    fontSize: 30, fontWeight: '800', color: '#fff',
    letterSpacing: -0.8, marginBottom: 8,
  },
  subtitle: { fontSize: 15, color: 'rgba(255,255,255,0.5)', marginBottom: 36 },
  otpWrap: { marginBottom: 32, alignItems: 'center' },
  otpInput: {
    width: '100%',
    maxWidth: 220,
    height: 64,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 16,
    paddingLeft: 16,
  },
  otpInputFocused: { borderColor: '#A78BFA', backgroundColor: 'rgba(167,139,250,0.06)' },
  resendRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 32 },
  resendText: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  resendTimer: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  resendLink: { fontSize: 13, color: '#A78BFA', fontWeight: '700' },
  verifyBtn: {
    width: '100%', height: 60, borderRadius: 18,
    backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },
  verifyBtnText: { fontSize: 17, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },
});
