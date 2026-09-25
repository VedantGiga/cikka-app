import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Keyboard,
  Animated,
  Easing,
  Platform,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';

export interface AuthOtpScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthOtpScreen({ onNavigate, onBack, data }: AuthOtpScreenProps) {
  const insets = useSafeAreaInsets();
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(24);
  const [canResend, setCanResend] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Keyboard elevation animation for Continue button
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;

  const phone = data?.phone || '9876543210';
  const maskedPhone =
    phone.length >= 10
      ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`
      : '+91 98765 43210';

  useEffect(() => {
    if (data?.devOtp) {
      setOtp(String(data.devOtp));
    }
  }, [data]);

  useEffect(() => {
    if (countdown <= 0) {
      setCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const keyboardHeight = e?.endCoordinates?.height || 280;
      // Lift cleanly directly above the keyboard
      const lift = Math.max(keyboardHeight - insets.bottom + 4, 0);
      const duration = Platform.OS === 'ios' ? (e?.duration || 260) : 220;

      Animated.timing(keyboardShiftAnim, {
        toValue: lift,
        duration,
        easing: Easing.bezier(0.2, 0.9, 0.3, 1),
        useNativeDriver: false,
      }).start();
    };

    const handleKeyboardHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? (e?.duration || 250) : 200;

      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration,
        easing: Easing.bezier(0.2, 0.9, 0.3, 1),
        useNativeDriver: false,
      }).start();
    };

    const showSubWill = Keyboard.addListener('keyboardWillShow', handleKeyboardShow);
    const showSubDid = Keyboard.addListener('keyboardDidShow', handleKeyboardShow);
    const hideSubWill = Keyboard.addListener('keyboardWillHide', handleKeyboardHide);
    const hideSubDid = Keyboard.addListener('keyboardDidHide', handleKeyboardHide);

    return () => {
      showSubWill.remove();
      showSubDid.remove();
      hideSubWill.remove();
      hideSubDid.remove();
    };
  }, [insets.bottom]);

  const handleResend = () => {
    setCountdown(30);
    setCanResend(false);
    setOtp('');
    setToastMsg('New verification code sent.');
    setToastVisible(true);
  };

  const isCompleteOtp = otp.length === 4 || otp.length === 6;

  const handleSubmit = () => {
    if (!isCompleteOtp) {
      setToastMsg('Please enter a valid OTP code.');
      setToastVisible(true);
      return;
    }
    onNavigate?.('auth-pan', { phone, otp });
  };

  const baseBottomPadding = Math.max(insets.bottom, 12) + 14;

  return (
    <View style={styles.container}>
      {/* Dark Radial Background */}
      <View style={styles.bgGlow} pointerEvents="none">
        <LinearGradient
          colors={['#160f29', '#090710', '#05040a']}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16,
            paddingBottom: 20,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topArea}>
          {/* Circular Back Button (Luxury Obsidian) */}
          <TouchableOpacity
            onPress={onBack}
            style={styles.circleBackBtn}
            activeOpacity={0.7}
          >
            <CikkaIcon name="ArrowLeft" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Left-Aligned Header & Subtitle */}
          <Text style={styles.title}>Verify account with OTP</Text>
          <Text style={styles.subtitle}>
            We've sent 6-code to <Text style={styles.phoneHighlight}>{maskedPhone}</Text>
          </Text>

          {/* Singular Floating Typography OTP (Zero Blinking Cursor, Zero Partitions) */}
          <View style={styles.floatingOtpWrap}>
            <TextInput
              style={styles.floatingOtpInput}
              value={otp}
              onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="••••••"
              placeholderTextColor="rgba(255, 255, 255, 0.2)"
              autoFocus
              autoComplete="one-time-code"
              caretHidden={true}
              cursorColor="transparent"
              selectionColor="transparent"
            />
          </View>

          {/* Status Feedback Row */}
          <View style={styles.feedbackRow}>
            {canResend ? (
              <TouchableOpacity onPress={handleResend} activeOpacity={0.7}>
                <Text style={styles.resendActionText}>Resend code</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.timerText}>
                Resend code in{' '}
                <Text style={styles.timerNumber}>
                  00:{countdown < 10 ? `0${countdown}` : countdown}
                </Text>
              </Text>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Area: Continue Button floating cleanly above keyboard */}
      <Animated.View
        style={[
          styles.bottomArea,
          {
            paddingBottom: Animated.add(keyboardShiftAnim, baseBottomPadding),
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.continueBtn,
            !isCompleteOtp && styles.continueBtnDisabled,
          ]}
          onPress={handleSubmit}
          disabled={!isCompleteOtp}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.continueBtnText,
              !isCompleteOtp && styles.continueBtnTextDisabled,
            ]}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Toast Alert */}
      <CikkaToastAlert
        visible={toastVisible}
        message={toastMsg}
        type="error"
        onDismiss={() => setToastVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05040a',
  },
  bgGlow: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  topArea: {
    width: '100%',
  },
  circleBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#27272a',
    backgroundColor: '#18181b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 34,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
    marginBottom: 36,
  },
  phoneHighlight: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  floatingOtpWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  floatingOtpInput: {
    width: '100%',
    textAlign: 'center',
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 14,
    paddingLeft: 14,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  feedbackRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 24,
  },
  timerText: {
    fontSize: 13,
    color: '#a1a1aa',
  },
  timerNumber: {
    color: '#FFFFFF',
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  resendActionText: {
    fontSize: 13,
    color: '#c084fc',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  bottomArea: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 10,
    backgroundColor: 'transparent',
  },
  continueBtn: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 6,
  },
  continueBtnDisabled: {
    backgroundColor: '#27272a',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
  },
  continueBtnTextDisabled: {
    color: '#71717a',
  },
});
