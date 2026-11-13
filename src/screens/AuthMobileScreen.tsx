import React, { useState, useRef, useEffect } from 'react';
import '@/utils/applyGlobalFont';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  Dimensions,
  Modal,
  Animated,
  Easing,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
  PermissionsAndroid,
} from 'react-native';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardShowcase } from '@/components/auth/CardShowcase';
import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const SCREEN_HEIGHT = Math.min(WIN_HEIGHT || 844, 900);

export interface AuthMobileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  loading?: boolean;
  data?: any;
}

export default function AuthMobileScreen({ onNavigate, onBack, loading = false, data }: AuthMobileScreenProps) {
  const insets = useSafeAreaInsets();
  const [isSignInMode, setIsSignInMode] = useState(data?.isSignIn === 'true' || data?.isSignIn === true);
  const [mobileNumber, setMobileNumber] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [termsModalVisible, setTermsModalVisible] = useState(false);

  // Direct sequential system default permission asking popups on Welcome to Cikka screen
  useEffect(() => {
    let isMounted = true;

    const requestSequentialSystemPermissions = async () => {
      try {
        // Wait 600ms for Welcome to Cikka entrance animation to settle
        await new Promise((res) => setTimeout(res, 600));
        if (!isMounted) return;

        if (Platform.OS === 'android') {
          const apiLevel =
            typeof Platform.Version === 'number'
              ? Platform.Version
              : parseInt(String(Platform.Version), 10) || 30;

          const perms: any[] = [
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ];

          if (apiLevel >= 33) {
            perms.push('android.permission.POST_NOTIFICATIONS');
          }

          try {
            await PermissionsAndroid.requestMultiple(perms);
          } catch (e) {
            console.warn('[Permissions] Android requestMultiple error:', e);
          }
        } else {
          // iOS Prompts: Location for BBPS / Financial Security
          try {
            await Location.requestForegroundPermissionsAsync();
          } catch (e) {}
        }
      } catch (err) {
        console.warn('[Permissions] Sequential error:', err);
      }
    };

    requestSequentialSystemPermissions();

    return () => {
      isMounted = false;
    };
  }, []);

  // Animated values for smooth upward glide when keyboard appears
  const sheetTranslateY = useRef(new Animated.Value(0)).current;
  const topSectionShift = useRef(new Animated.Value(0)).current;
  const topSectionOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const keyboardHeight = e?.endCoordinates?.height || 300;
      // Lift the compact sheet cleanly above the software keyboard including the bottom T&C disclaimer line
      const lift = Math.max(keyboardHeight - (Platform.OS === 'android' ? 0 : insets.bottom) + 16, 0);
      const duration = Platform.OS === 'ios' ? (e?.duration || 260) : 200;

      Animated.parallel([
        Animated.timing(sheetTranslateY, {
          toValue: -lift,
          duration,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.timing(topSectionShift, {
          toValue: -lift * 0.40,
          duration,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.timing(topSectionOpacity, {
          toValue: 0.75,
          duration,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1),
          useNativeDriver: true,
        }),
      ]).start();
    };

    const handleKeyboardHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? (e?.duration || 250) : 200;

      Animated.parallel([
        Animated.timing(sheetTranslateY, {
          toValue: 0,
          duration,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.timing(topSectionShift, {
          toValue: 0,
          duration,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.timing(topSectionOpacity, {
          toValue: 1.0,
          duration,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1),
          useNativeDriver: true,
        }),
      ]).start();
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

  const handlePhoneChange = (val: string) => {
    const raw = val.replace(/\D/g, '');
    const isBypassInput = raw.startsWith('1111111111');
    const maxLen = isBypassInput ? 11 : 10;
    let clean = raw.slice(0, maxLen);
    if (clean.length > 5) {
      clean = clean.slice(0, 5) + ' ' + clean.slice(5);
    }
    setMobileNumber(clean);
  };

  const clearInput = () => {
    setMobileNumber('');
  };

  const cleanDigits = mobileNumber.replace(/\D/g, '');
  const isBypassPhone = cleanDigits === '11111111111' || cleanDigits === '1111111111';
  const isPhoneValid = cleanDigits.length === 10 || isBypassPhone;
  const isSubmitEnabled = isPhoneValid && consentChecked && !loading;

  const handleSubmit = () => {
    Keyboard.dismiss();
    if (!isSubmitEnabled) {
      return;
    }
    onNavigate?.('auth-otp', { phone: cleanDigits, isSignIn: isSignInMode });
  };

  return (
    <View style={styles.container}>
      {/* ── TOP SECTION: ANIMATED 5-CARD CONVEYOR WITH DEEP OBSIDIAN & PURPLE GRADIENT ── */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.topSection}>
          <LinearGradient
            colors={['#1c1135', '#160d2b', '#10091e', '#0a0614', '#05030a']}
            locations={[0, 0.22, 0.48, 0.75, 1.0]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Top-Right Cyan/Blue Ambient Aura matching Reference Screenshot */}
          <LinearGradient
            colors={['rgba(0, 168, 255, 0.22)', 'rgba(2, 132, 199, 0.08)', 'transparent']}
            locations={[0, 0.45, 1.0]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.2, y: 0.75 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Left-Side Violet/Purple Ambient Aura matching Reference Screenshot */}
          <LinearGradient
            colors={['rgba(123, 44, 255, 0.24)', 'rgba(88, 28, 135, 0.08)', 'transparent']}
            locations={[0, 0.45, 1.0]}
            start={{ x: 0, y: 0.35 }}
            end={{ x: 0.85, y: 0.8 }}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            style={[
              styles.cardShowcaseWrap,
              {
                transform: [{ translateY: topSectionShift }],
                opacity: topSectionOpacity,
              },
            ]}
          >
            <CardShowcase />
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>

      {/* ── BOTTOM SHEET: TIGHT, ZERO-WASTE HIGH-CONTRAST LIGHT SURFACE MATCHING AUTH.HTML ── */}
      <Animated.View
        style={[
          styles.bottomSheet,
          {
            minHeight: Math.max(350, SCREEN_HEIGHT * 0.43),
            paddingBottom: Math.max(insets.bottom + 18, 32),
            transform: [{ translateY: sheetTranslateY }],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.sheetInner}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* iOS Sheet Indicator Pill */}
          <View style={styles.sheetIndicatorPill} />

          <Text style={styles.sheetTitle}>
            {isSignInMode ? 'Welcome Back' : 'Welcome to Cikka'}
          </Text>
          <Text style={styles.sheetSubtitle}>
            {isSignInMode ? 'Sign in to your registered Cikka account' : 'Enter your mobile number to begin'}
          </Text>

          {/* Mobile Input Group */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>MOBILE NUMBER</Text>
            <View style={styles.inputBox}>
              {/* 🇮🇳 +91 Prefix */}
              <View style={styles.prefixPill}>
                <Text style={styles.flagEmoji}>🇮🇳</Text>
                <Text style={styles.prefixText}>+91</Text>
              </View>

              {/* Input Field */}
              <TextInput
                style={styles.textInput}
                value={mobileNumber}
                onChangeText={handlePhoneChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                keyboardType="phone-pad"
                maxLength={11}
                placeholder="98765 43210"
                placeholderTextColor="#9ca3af"
              />

              {/* Clear Button */}
              {mobileNumber.length > 0 && (
                <TouchableOpacity onPress={clearInput} style={styles.clearBtn} activeOpacity={0.7}>
                  <CikkaIcon name="XCircle" size={18} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* RBI Credit Consent Checkbox */}
          <TouchableOpacity
            style={styles.consentRow}
            onPress={() => setConsentChecked(!consentChecked)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.checkbox,
                consentChecked && styles.checkboxChecked,
              ]}
            >
              {consentChecked && <CikkaIcon name="Check" size={11} color="#FFFFFF" />}
            </View>
            <Text style={styles.consentText}>
              Please allow Cikka to access your credit details from RBI-approved institutions.
            </Text>
          </TouchableOpacity>

          {/* Bottom CTA & Disclaimers */}
          <View style={styles.bottomActions}>
            <TouchableOpacity
              style={[
                styles.continueBtn,
                !isSubmitEnabled && styles.continueBtnDisabled,
                loading && { opacity: 0.75 },
              ]}
              onPress={handleSubmit}
              disabled={!isSubmitEnabled}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text
                    style={[
                      styles.continueBtnText,
                      !isSubmitEnabled && styles.continueBtnTextDisabled,
                    ]}
                  >
                    {isSignInMode ? 'Sign In & Get OTP' : 'Continue & Get OTP'}
                  </Text>
                  <CikkaIcon
                    name="ArrowRight"
                    size={18}
                    color={isSubmitEnabled ? '#FFFFFF' : '#9ca3af'}
                  />
                </>
              )}
            </TouchableOpacity>

            {/* Toggle Mode: Sign In vs New Onboarding */}
            <TouchableOpacity
              style={styles.toggleModeBtn}
              activeOpacity={0.75}
              onPress={() => setIsSignInMode(!isSignInMode)}
            >
              <Text style={styles.toggleModeText}>
                {isSignInMode ? (
                  <>New to Cikka? <Text style={styles.toggleModeHighlight}>Create account</Text></>
                ) : (
                  <>Already have an account? <Text style={styles.toggleModeHighlight}>Sign In</Text></>
                )}
              </Text>
            </TouchableOpacity>

            <Text style={styles.disclaimerText}>
              By continuing you agree to our{' '}
              <Text
                style={styles.disclaimerLink}
                onPress={() => setTermsModalVisible(true)}
              >
                Terms
              </Text>{' '}
              and{' '}
              <Text
                style={styles.disclaimerLink}
                onPress={() => setTermsModalVisible(true)}
              >
                Privacy Policy
              </Text>
            </Text>
          </View>
        </ScrollView>
      </Animated.View>

      {/* Toast Alert */}
      <CikkaToastAlert
        visible={toastVisible}
        message={toastMsg}
        type="error"
        onDismiss={() => setToastVisible(false)}
      />

      {/* Terms Modal */}
      <Modal
        visible={termsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTermsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <CikkaBlurBackdrop onPress={() => setTermsModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Terms &amp; Privacy Policy</Text>
              <TouchableOpacity
                onPress={() => setTermsModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <CikkaIcon name="X" size={18} color="#D1D5DB" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              <Text style={styles.modalText}>
                By using Cikka, you consent to secure credit profile fetching directly from
                RBI-approved bureaus. Your data is encrypted with 256-bit SSL technology.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05040a',
  },
  topSection: {
    flex: 1,
    width: '100%',
    backgroundColor: '#080713',
    overflow: 'hidden',
    position: 'relative',
  },
  cardShowcaseWrap: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  bottomSheet: {
    backgroundColor: '#F2F2F5',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 26,
    paddingTop: 16,
    marginTop: -44,
    zIndex: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.45,
    shadowRadius: 42,
    elevation: 20,
  },
  sheetIndicatorPill: {
    width: 38,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#d1d5db',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetInner: {
    paddingBottom: 4,
  },
  sheetTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 24,
    color: '#111111',
    letterSpacing: -0.5,
    marginBottom: 3,
  },
  sheetSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#6b7280',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    color: '#4b5563',
    letterSpacing: 0.8,
    marginBottom: 7,
  },
  inputBox: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E1E3E8',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputBoxFocused: {},
  prefixPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 14,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  flagEmoji: {
    fontSize: 15,
  },
  prefixText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#374151',
  },
  textInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 14,
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: '#111111',
    letterSpacing: 0.5,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  clearBtn: {
    paddingRight: 14,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 6,
    marginBottom: 16,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  consentText: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#374151',
    lineHeight: 16,
  },
  bottomActions: {
    marginTop: 6,
  },
  continueBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: '#111111',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  continueBtnDisabled: {
    backgroundColor: '#e5e7eb',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },
  continueBtnTextDisabled: {
    color: '#9ca3af',
  },
  disclaimerText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#111111',
    textAlign: 'center',
    marginTop: 8,
  },
  toggleModeBtn: {
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleModeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#6B7280',
  },
  toggleModeHighlight: {
    fontFamily: 'Inter_700Bold',
    color: '#7C3AED',
  },
  disclaimerLink: {
    color: '#7c3aed',
    fontFamily: 'Inter_700Bold',
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#13111F',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 36,
    borderWidth: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#201D33',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#D1D5DB',
    lineHeight: 22,
  },
});
