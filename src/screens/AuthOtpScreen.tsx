import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export interface AuthOtpScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthOtpScreen({ onNavigate, onBack, data }: AuthOtpScreenProps) {
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [timer, setTimer] = useState(30);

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
    ? `+91 ${phone.slice(0,5)} ${phone.slice(5)}`
    : '+91 ••••• •••••';

  const handleVerify = () => {
    if (otp.length !== 4) {
      alert('Please enter the 4-digit OTP.');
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
        colors={['rgba(107,46,210,0.1)', '#050507', '#050507']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 1 }}
        end={{ x: 0.5, y: 0 }}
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 52, paddingBottom: 48 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 28 },
  backIcon: { fontSize: 20, color: 'rgba(255,255,255,0.5)', lineHeight: 20 },
  backText: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  title: {
    fontSize: 26, fontWeight: '700', color: '#fff',
    letterSpacing: -0.5, marginBottom: 6,
  },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 32 },
  otpWrap: { marginBottom: 28, alignItems: 'center' },
  otpInput: {
    width: '100%',
    maxWidth: 200,
    height: 56,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 14,
    paddingLeft: 14,
  },
  otpInputFocused: { borderColor: '#7C3AED' },
  resendRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 28 },
  resendText: { fontSize: 12, color: 'rgba(255,255,255,0.3)' },
  resendTimer: { fontSize: 12, color: 'rgba(255,255,255,0.3)' },
  resendLink: { fontSize: 12, color: '#A78BFA', fontWeight: '500' },
  verifyBtn: {
    width: '100%', height: 52, borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  verifyBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
