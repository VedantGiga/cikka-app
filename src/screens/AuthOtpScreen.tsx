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
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';

export interface AuthOtpScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  loading?: boolean;
  data?: any;
}

export default function AuthOtpScreen({ onNavigate, onBack, loading = false, data }: AuthOtpScreenProps) {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);

  // Default to 842916 matching reference screenshot and Auth.html
  const [otp, setOtp] = useState<string>(() => {
    if (data?.devOtp !== undefined && data?.devOtp !== null) {
      return String(data.devOtp);
    }
    return '842916';
  });

  // 2 minutes countdown logic (120 seconds)
  const [countdown, setCountdown] = useState(120);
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
    if (data?.devOtp !== undefined && data?.devOtp !== null) {
      setOtp(String(data.devOtp));
    }
  }, [data?.devOtp]);

  // 2-minute countdown timer effect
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

  // Keyboard show / hide listener for smooth button lifting
  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const keyboardHeight = e?.endCoordinates?.height || 280;
      const lift = Math.max(keyboardHeight - insets.bottom + 6, 0);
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
    setCountdown(120); // Reset to 2 minutes
    setCanResend(false);
    setOtp('');
    setToastMsg('New verification code sent.');
    setToastVisible(true);
    inputRef.current?.focus();
  };

  const handleOtpChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setOtp(clean);
  };

  const isCompleteOtp = otp.length === 6;

  const handleSubmit = () => {
    if (loading) return;
    if (!isCompleteOtp) {
      setToastMsg('Please enter a valid 6-digit OTP code.');
      setToastVisible(true);
      return;
    }
    Keyboard.dismiss();
    onNavigate?.('auth-pan', { phone, otp });
  };

  // Format countdown into MM:SS (e.g. 02:00, 01:59)
  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const formattedCountdown = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const baseBottomPadding = Math.max(insets.bottom, 16) + 16;

  return (
    <View style={styles.container}>
      {/* ── Background: Smooth Seamless Deep Obsidian & Purple Gradient (Zero Circles) ── */}
      <LinearGradient
        colors={['#1c1135', '#160d2b', '#10091e', '#0a0614', '#05030a']}
        locations={[0, 0.22, 0.48, 0.75, 1.0]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <TouchableWithoutFeedback onPress={() => inputRef.current?.focus()}>
        <View style={[styles.mainLayout, { paddingTop: insets.top + 12 }]}>
          {/* ── Top Bar: Back Button on Left ── */}
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={onBack}
              style={styles.circleBackBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <CikkaIcon name="ArrowLeft" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* ── Upper Content: Centered Text + Upper Side OTP Field ── */}
          <View style={styles.upperContent}>
            {/* Title & Subtitle in middle */}
            <Text style={styles.title}>Verify account with OTP</Text>
            <Text style={styles.subtitle}>
              We've sent 6-code to <Text style={styles.phoneHighlight}>{maskedPhone}</Text>
            </Text>

            {/* Floating Typography OTP Field on Upper Side */}
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => inputRef.current?.focus()}
              style={styles.otpInteractiveArea}
            >
              <View style={styles.otpDigitsRow}>
                {[0, 1, 2, 3, 4, 5].map((index) => {
                  const digit = otp[index];
                  return (
                    <View key={index} style={styles.otpDigitSlot}>
                      <Text
                        style={[
                          styles.otpDigitText,
                          !digit && styles.otpPlaceholderText,
                        ]}
                      >
                        {digit ? digit : '•'}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {/* Invisible native TextInput */}
              <TextInput
                ref={inputRef}
                style={styles.hiddenInput}
                value={otp}
                onChangeText={handleOtpChange}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                caretHidden
                cursorColor="transparent"
                selectionColor="transparent"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
              />
            </TouchableOpacity>

            {/* Status Feedback Row / Resend Timer */}
            <View style={styles.statusSection}>
              {/* Glowing Purple Bullet Badge */}
              {isCompleteOtp ? (
                <View style={styles.statusBadgeWrap}>
                  <View style={styles.glowingDotWrap}>
                    <View style={styles.glowingDotHalo} />
                    <View style={styles.glowingDotCore} />
                  </View>
                  <Text style={styles.statusBadgeText}>
                    Code auto-filled • Ready to continue
                  </Text>
                </View>
              ) : null}

              {/* 2-Minute Resend Countdown Logic */}
              {(!isCompleteOtp || canResend) && (
                <View style={styles.timerWrap}>
                  {canResend ? (
                    <TouchableOpacity
                      onPress={handleResend}
                      activeOpacity={0.7}
                      style={styles.resendBtn}
                    >
                      <Text style={styles.resendActionText}>Resend code</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.timerText}>
                      Resend code in{' '}
                      <Text style={styles.timerNumber}>{formattedCountdown}</Text>
                    </Text>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* Flexible Space pushes button to bottom */}
          <View style={styles.flexibleSpacer} />

          {/* ── Bottom Area: Square (Rounded Rectangle) Continue Button ── */}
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
                (!isCompleteOtp || loading) && styles.continueBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!isCompleteOtp || loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text
                  style={[
                    styles.continueBtnText,
                    !isCompleteOtp && styles.continueBtnTextDisabled,
                  ]}
                >
                  Continue
                </Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>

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
    backgroundColor: '#05030a',
  },
  mainLayout: {
    flex: 1,
  },
  topBar: {
    width: '100%',
    paddingHorizontal: 24,
    marginBottom: 12,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  upperContent: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 34,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 36,
  },
  phoneHighlight: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  otpInteractiveArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 18,
  },
  otpDigitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  otpDigitSlot: {
    width: 46,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigitText: {
    fontSize: 46,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    textAlign: 'center',
    includeFontPadding: false,
  },
  otpPlaceholderText: {
    fontSize: 34,
    color: 'rgba(255, 255, 255, 0.18)',
    fontWeight: '600',
  },
  hiddenInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
    fontSize: 1,
    color: 'transparent',
  },
  statusSection: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 28,
  },
  statusBadgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowingDotWrap: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },
  glowingDotHalo: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(168, 85, 247, 0.4)',
  },
  glowingDotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#c084fc',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 3,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(244, 244, 245, 0.88)',
    letterSpacing: 0.1,
  },
  timerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  timerText: {
    fontSize: 13,
    color: '#a1a1aa',
    letterSpacing: 0.1,
  },
  timerNumber: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  resendBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  resendActionText: {
    fontSize: 13,
    color: '#c084fc',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  flexibleSpacer: {
    flex: 1,
  },
  bottomArea: {
    width: '100%',
    paddingHorizontal: 24,
    backgroundColor: 'transparent',
  },
  continueBtn: {
    width: '100%',
    height: 54,
    borderRadius: 14, // Square button style (rounded-2xl) matching reference & Auth.html
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 5,
  },
  continueBtnDisabled: {
    backgroundColor: '#27272a',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.2,
  },
  continueBtnTextDisabled: {
    color: '#71717a',
  },
});

