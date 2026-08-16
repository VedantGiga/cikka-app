import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface AuthOtpScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthOtpScreen({ onNavigate, onBack, data }: AuthOtpScreenProps) {
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(30);
  const inputs = useRef<Array<TextInput | null>>([]);

  // Auto-populate devOtp helper if present
  useEffect(() => {
    if (data?.devOtp) {
      const code = String(data.devOtp);
      if (code.length === 4) {
        setOtp(code.split(''));
      }
    }
  }, [data]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChangeText = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text.slice(-1);
    setOtp(newOtp);

    // Auto focus next
    if (text && index < 3) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const code = otp.join('');
    if (code.length !== 4) {
      alert('Please enter a valid 4-digit OTP.');
      return;
    }
    // Navigate to PAN screen after OTP verification
    onNavigate?.('auth-pan', { phone: data?.phone, otp: code });
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#4C1D95', '#2E1065']} style={StyleSheet.absoluteFill} />

      <ScrollView contentContainerStyle={styles.scrollBody} bounces={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verification</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Info */}
        <View style={styles.infoSection}>
          <Text style={styles.title}>Confirm your OTP</Text>
          <Text style={styles.subtitle}>
            We sent a verification code to {data?.phone || 'your phone'}.
            {data?.devOtp ? `\n(Dev Auto-fill OTP: ${data.devOtp})` : ''}
          </Text>
        </View>

        {/* Bottom Form Sheet */}
        <LinearGradient colors={['#161026', '#0A0810']} style={styles.bottomSheet}>
          <View style={styles.dragHandle} />

          <Text style={styles.inputLabel}>ENTER 4-DIGIT CODE</Text>
          
          <View style={styles.otpContainer}>
            {otp.map((digit, idx) => (
              <TextInput
                key={idx}
                ref={(ref) => { inputs.current[idx] = ref; }}
                style={styles.otpBox}
                keyboardType="number-pad"
                maxLength={1}
                value={digit}
                onChangeText={(text) => handleChangeText(text, idx)}
                onKeyPress={(e) => handleKeyPress(e, idx)}
                placeholder="-"
                placeholderTextColor="rgba(255,255,255,0.15)"
              />
            ))}
          </View>

          <View style={styles.resendRow}>
            {timer > 0 ? (
              <Text style={styles.resendText}>Resend code in {timer}s</Text>
            ) : (
              <TouchableOpacity onPress={() => setTimer(30)}>
                <Text style={styles.resendLink}>Resend Code</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleVerify}
            style={styles.continueBtn}
          >
            <Text style={styles.continueBtnText}>Verify OTP</Text>
            <CikkaIcon name="Check" color="#fff" size={18} />
          </TouchableOpacity>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollBody: { flexGrow: 1, justifyContent: 'space-between' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  infoSection: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 28 },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.8, marginBottom: 8 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 18 },
  bottomSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 16,
    flex: 1,
    justifyContent: 'flex-end',
  },
  dragHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', alignSelf: 'center', marginBottom: 24 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 16, textAlign: 'center' },
  otpContainer: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 28 },
  otpBox: {
    width: 56,
    height: 64,
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  resendRow: { alignItems: 'center', marginBottom: 28 },
  resendText: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  resendLink: { fontSize: 13, color: '#A78BFA', fontWeight: '600' },
  continueBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
