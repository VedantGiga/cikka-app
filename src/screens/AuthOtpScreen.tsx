import { CikkaToastAlert } from '@/components/CikkaComponents';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { useSmsOtpAutofill, logSmsRetrieverHash } from '../hooks/useSmsOtpAutofill';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';

export interface AuthOtpScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  loading?: boolean;
  errorMessage?: string | null;
  onClearError?: () => void;
  data?: any;
}

export default function AuthOtpScreen({
  onNavigate,
  onBack,
  loading = false,
  errorMessage = null,
  onClearError,
  data,
}: AuthOtpScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const isCompactTabletHeight = isTablet && windowHeight < 850;
  const isWideTablet = isTablet && windowWidth >= 860;
  const inputRef = useRef<TextInput>(null);
  const phone = data?.phone || '';
  // Set when the user logged in with an alternate number: the code went to the main number.
  const otpSentTo: string = typeof data?.otpSentTo === 'string' ? data.otpSentTo : '';
  const cleanPhone = phone.replace(/\D/g, '');

  // OTP input starts empty so user enters their code
  const [otp, setOtp] = useState<string>('');

  // Android: fill the code from the SMS automatically (SMS Retriever; no SMS permission needed).
  const [resendCount, setResendCount] = useState(0);
  useSmsOtpAutofill((code) => {
    setOtp(code);
    inputRef.current?.focus();
  }, true, 6, resendCount);
  useEffect(() => {
    if (__DEV__) logSmsRetrieverHash();
  }, []);

  // 2 minutes countdown logic (120 seconds)
  const [countdown, setCountdown] = useState(120);
  const [canResend, setCanResend] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Keyboard elevation animation for Continue button
  const keyboardShiftAnim = useState(() => new Animated.Value(0))[0];
  const vpScaleRef = useViewportScaleRef();

  const maskedPhone =
    phone.length >= 10
      ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`
      : '+91 98765 43210';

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

  // Keyboard show / hide listener to lift the Continue button above the keyboard
  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const keyboardHeight = (e?.endCoordinates?.height || 280) / vpScaleRef.current;
      const lift = Math.max(keyboardHeight - (Platform.OS === 'android' ? 0 : insets.bottom) + 8, 0);
      const duration = Platform.OS === 'ios' ? (e?.duration || 260) : 200;

      Animated.timing(keyboardShiftAnim, {
        toValue: lift,
        duration,
        easing: Easing.bezier(0.2, 0.9, 0.3, 1),
        useNativeDriver: true,
      }).start();
    };

    const handleKeyboardHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? (e?.duration || 250) : 180;

      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration,
        easing: Easing.bezier(0.2, 0.9, 0.3, 1),
        useNativeDriver: true,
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
    onClearError?.();
    setCountdown(120); // Reset to 2 minutes
    setResendCount((n) => n + 1);
    setCanResend(false);
    setOtp('');
    setToastMsg('New verification code sent.');
    setToastVisible(true);
    inputRef.current?.focus();
  };

  const handleOtpChange = (val: string) => {
    if (errorMessage) onClearError?.();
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
    onNavigate?.('first-card', { phone, otp });
  };

  // Format countdown into MM:SS (e.g. 02:00, 01:59)
  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const formattedCountdown = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const baseBottomPadding = isTablet
    ? Math.max(insets.bottom + 28, isCompactTabletHeight ? 28 : 48)
    : Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);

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

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View
          style={[
            styles.mainLayout,
            {
              paddingTop: isTablet
                ? insets.top + (isCompactTabletHeight ? 42 : 72)
                : insets.top + 28,
            },
          ]}
        >

          {/* ── Upper Content: Centered Text + Upper Side OTP Field ── */}
          <View style={[styles.upperContent, isTablet && styles.upperContentTablet]}>
            {/* Title & Subtitle in middle */}
            <Text
              style={[
                styles.title,
                isTablet && (isCompactTabletHeight ? styles.titleTabletCompact : styles.titleTablet),
              ]}
            >
              Verify account with OTP
            </Text>
            <Text
              style={[
                styles.subtitle,
                isTablet && (isCompactTabletHeight ? styles.subtitleTabletCompact : styles.subtitleTablet),
              ]}
            >
              {otpSentTo ? (
                <>
                  {maskedPhone} is your alternate number. We've sent the code to your registered number{' '}
                  <Text style={styles.phoneHighlight}>{otpSentTo}</Text>
                </>
              ) : (
                <>
                  We've sent a 6-digit code to <Text style={styles.phoneHighlight}>{maskedPhone}</Text>
                </>
              )}
            </Text>

            {/* Floating Typography OTP Field on Upper Side */}
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => inputRef.current?.focus()}
              style={[styles.otpInteractiveArea, isTablet && styles.otpInteractiveAreaTablet]}
            >
              <View
                style={[
                  styles.otpDigitsRow,
                  isTablet && { gap: isWideTablet ? 28 : 20 },
                ]}
              >
                {[0, 1, 2, 3, 4, 5].map((index) => {
                  const digit = otp[index];
                  return (
                    <View
                      key={index}
                      style={[
                        styles.otpDigitSlot,
                        isTablet && (isCompactTabletHeight ? styles.otpDigitSlotTabletCompact : styles.otpDigitSlotTablet),
                      ]}
                    >
                      <Text
                        style={[
                          styles.otpDigitText,
                          isTablet && (isCompactTabletHeight ? styles.otpDigitTextTabletCompact : styles.otpDigitTextTablet),
                          !digit && styles.otpPlaceholderText,
                          !digit && isTablet && styles.otpPlaceholderTextTablet,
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
                caretHidden
                cursorColor="transparent"
                selectionColor="transparent"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
              />
            </TouchableOpacity>

            {/* Status Feedback Row / Resend Timer */}
            <View style={[styles.statusSection, isTablet && styles.statusSectionTablet]}>
              {errorMessage ? (
                <View style={styles.statusBadgeWrap}>
                  <Svg
                    width={isTablet ? 18 : 15}
                    height={isTablet ? 18 : 15}
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <Circle cx="12" cy="12" r="10" stroke="#9CA3AF" strokeWidth={2} />
                    <Line x1="12" y1="16" x2="12" y2="12" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" />
                    <Line x1="12" y1="8" x2="12.01" y2="8" stroke="#9CA3AF" strokeWidth={2.2} strokeLinecap="round" />
                  </Svg>
                  <Text style={[styles.statusBadgeText, { color: '#9CA3AF' }, isTablet && styles.statusBadgeTextTablet]}>
                    {errorMessage}
                  </Text>
                </View>
              ) : isCompleteOtp ? (
                <View style={styles.statusBadgeWrap}>
                  <View style={[styles.glowingDotWrap, isTablet && styles.glowingDotWrapTablet]}>
                    <View style={[styles.glowingDotHalo, isTablet && styles.glowingDotHaloTablet]} />
                    <View style={[styles.glowingDotCore, isTablet && styles.glowingDotCoreTablet]} />
                  </View>
                  <Text style={[styles.statusBadgeText, isTablet && styles.statusBadgeTextTablet]}>
                    Code entered • Ready to continue
                  </Text>
                </View>
              ) : null}

              {/* 2-Minute Resend Countdown Logic (kept visible below error message) */}
              {(!isCompleteOtp || canResend || !!errorMessage) && (
                <View style={styles.timerWrap}>
                  {canResend ? (
                    <TouchableOpacity
                      onPress={handleResend}
                      activeOpacity={0.7}
                      style={styles.resendBtn}
                    >
                      <Text style={[styles.resendActionText, isTablet && styles.resendActionTextTablet]}>
                        Resend code
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.timerText, isTablet && styles.timerTextTablet]}>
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

          {/* ── Bottom Area: Rounded Continue Button ── */}
          <Animated.View
            style={[
              styles.bottomArea,
              isTablet && styles.bottomAreaTablet,
              {
                paddingBottom: baseBottomPadding,
                transform: [
                  {
                    translateY: keyboardShiftAnim.interpolate({
                      inputRange: [0, 500],
                      outputRange: [0, -500],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.continueBtn,
                isTablet && (isCompactTabletHeight ? styles.continueBtnTabletCompact : styles.continueBtnTablet),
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
                    isTablet && (isCompactTabletHeight ? styles.continueBtnTextTabletCompact : styles.continueBtnTextTablet),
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
  // Tablet / iPad / Laptop responsive overrides (mobile styles above unchanged)
  upperContentTablet: {
    maxWidth: 920,
    alignSelf: 'center',
    paddingHorizontal: 36,
    marginTop: 28,
  },
  titleTablet: {
    fontSize: 46,
    lineHeight: 54,
    letterSpacing: -0.8,
    marginBottom: 12,
  },
  titleTabletCompact: {
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -0.7,
    marginBottom: 10,
  },
  subtitleTablet: {
    fontSize: 21,
    lineHeight: 30,
    marginBottom: 56,
  },
  subtitleTabletCompact: {
    fontSize: 18,
    lineHeight: 26,
    marginBottom: 40,
  },
  otpInteractiveAreaTablet: {
    marginBottom: 28,
  },
  otpDigitSlotTablet: {
    width: 78,
    height: 98,
  },
  otpDigitSlotTabletCompact: {
    width: 68,
    height: 86,
  },
  otpDigitTextTablet: {
    fontSize: 72,
  },
  otpDigitTextTabletCompact: {
    fontSize: 62,
  },
  otpPlaceholderTextTablet: {
    fontSize: 52,
  },
  statusSectionTablet: {
    minHeight: 40,
  },
  glowingDotWrapTablet: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  glowingDotHaloTablet: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  glowingDotCoreTablet: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  statusBadgeTextTablet: {
    fontSize: 19,
  },
  timerTextTablet: {
    fontSize: 19,
  },
  resendActionTextTablet: {
    fontSize: 19,
  },
  bottomAreaTablet: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  continueBtnTablet: {
    maxWidth: 480,
    alignSelf: 'center',
    height: 66,
    borderRadius: 22,
  },
  continueBtnTabletCompact: {
    maxWidth: 480,
    alignSelf: 'center',
    height: 60,
    borderRadius: 20,
  },
  continueBtnTextTablet: {
    fontSize: 19,
  },
  continueBtnTextTabletCompact: {
    fontSize: 17,
  },
});

