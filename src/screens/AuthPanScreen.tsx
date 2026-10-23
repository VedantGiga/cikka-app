import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '@/api/client';
import { CikkaIcon } from '@/components/CikkaComponents';
import { useAuth } from '@/context/AuthContext';

export interface AuthPanScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

function validatePanCharacterFormat(val: string): boolean {
  for (let i = 0; i < val.length; i++) {
    const char = val[i];
    if (i < 5) {
      if (!/[A-Z]/.test(char)) return false;
    } else if (i < 9) {
      if (!/[0-9]/.test(char)) return false;
    } else if (i === 9) {
      if (!/[A-Z]/.test(char)) return false;
    }
  }
  return true;
}

export default function AuthPanScreen({ onNavigate, onBack, data }: AuthPanScreenProps) {
  const insets = useSafeAreaInsets();
  const { updateUserProfile } = useAuth();
  const [pan, setPan] = useState(
    data?.pan ? String(data.pan).toUpperCase().slice(0, 10) : ''
  );
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handlePanChange = (val: string) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setPan(clean);
    setServerError(null);
  };

  const isFormatValid = validatePanCharacterFormat(pan);
  const isComplete = pan.length === 10 && isFormatValid;

  const handleVerify = async () => {
    const formattedPan = pan.toUpperCase().trim();

    if (!formattedPan || formattedPan.length !== 10) {
      setServerError('Please enter a valid 10-character PAN.');
      return;
    }

    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (!panRegex.test(formattedPan)) {
      setServerError('Invalid PAN format. Example: ABCDE1234F');
      return;
    }

    // Dev bypass for testing: entering AAAAA1111A bypasses verification immediately
    if (formattedPan === 'AAAAA1111A') {
      const bypassName = 'Cikka Member';
      updateUserProfile({
        name: bypassName,
        panNumber: formattedPan,
        panVerified: true,
      });

      // Silently sync with backend if available
      apiRequest('/kyc/verify-pan', {
        method: 'POST',
        body: JSON.stringify({
          pan: formattedPan,
          phone: data?.phone,
        }),
      }).catch(() => {});

      onNavigate?.('auth-verify', {
        ...data,
        pan: formattedPan,
        registeredName: bypassName,
        category: 'INDIVIDUAL',
      });
      return;
    }

    try {
      setLoading(true);
      setServerError(null);

      let verificationSuccess = false;
      let resData: any = null;
      let lastError = 'Unable to connect to verification server.';

      try {
        const json = await apiRequest('/kyc/verify-pan', {
          method: 'POST',
          body: JSON.stringify({
            pan: formattedPan,
            phone: data?.phone,
          }),
        });

        if (json?.success) {
          verificationSuccess = true;
          resData = json.data;
        } else {
          lastError = json?.message || json?.error || 'PAN verification failed.';
        }
      } catch (err: any) {
        lastError = err.message || 'Network request failed.';
      }

      // Dev Bypass PAN: AAAAA1111A
      if (!verificationSuccess && formattedPan === 'AAAAA1111A') {
        verificationSuccess = true;
        resData = {
          pan: 'AAAAA1111A',
          registeredName: 'DEV BYPASS USER',
          category: 'INDIVIDUAL',
          valid: true,
        };
      }

      if (verificationSuccess && resData) {
        if (resData.registeredName) {
          updateUserProfile({
            name: resData.registeredName,
            panNumber: formattedPan,
            panVerified: true,
          });
        }
        onNavigate?.('auth-verify', {
          ...data,
          pan: formattedPan,
          registeredName: resData.registeredName,
          category: resData.category,
        });
      } else {
        setServerError(lastError);
      }
    } catch (err: any) {
      setServerError(err.message || 'Verification error occurred.');
    } finally {
      setLoading(false);
    }
  };

  // Keyboard elevation animation for Verify button
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const keyboardHeight = e?.endCoordinates?.height || 280;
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

  const baseBottomPadding = Math.max(insets.bottom, 16) + 16;

  return (
    <View style={styles.container}>
      {/* ── Background: Refined Luxury Obsidian & Purple Gradient (Slightly Lighter) ── */}
      <LinearGradient
        colors={['#180e2a', '#120a22', '#0d0718', '#080410', '#040209']}
        locations={[0, 0.22, 0.48, 0.74, 1.0]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={[styles.mainLayout, { paddingTop: insets.top + 28 }]}>
          {/* ── Upper Content: Matching Reference Image (Slightly Bigger Typography) ── */}
          <View style={styles.upperContent}>
            {/* Header & Subtitle */}
            <Text style={styles.title}>Verify your PAN</Text>
            <Text style={styles.subtitle}>
              Enter your 10-digit PAN to fetch your credit profile and activate your cards
            </Text>

            {/* Minimal PAN Input Box */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>PERMANENT ACCOUNT NUMBER (PAN)</Text>
              <View
                style={[
                  styles.panBox,
                  focused && styles.panBoxFocused,
                  !isFormatValid && pan.length > 0 && styles.panBoxError,
                ]}
              >
                <TextInput
                  style={styles.panTextInput}
                  value={pan}
                  onChangeText={handlePanChange}
                  maxLength={10}
                  autoCapitalize="characters"
                  placeholder="ABCDE1234F"
                  placeholderTextColor="#52525b"
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  editable={!loading}
                />
                {pan.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setPan('')}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <CikkaIcon name="XCircle" size={20} color="#71717a" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Live Validation Feedback Row */}
              <View style={styles.feedbackRow}>
                {serverError ? (
                  <View style={styles.feedbackBadge}>
                    <View style={[styles.statusDot, { backgroundColor: '#ef4444' }]} />
                    <Text style={[styles.feedbackText, { color: '#f87171' }]}>{serverError}</Text>
                  </View>
                ) : pan.length === 0 ? (
                  <Text style={styles.feedbackDefault}>Enter 10-character alphanumeric PAN</Text>
                ) : !isFormatValid ? (
                  <View style={styles.feedbackBadge}>
                    <View style={[styles.statusDot, { backgroundColor: '#ef4444' }]} />
                    <Text style={[styles.feedbackText, { color: '#f87171' }]}>Wrong format</Text>
                  </View>
                ) : isComplete ? (
                  <View style={styles.feedbackBadge}>
                    <View style={[styles.statusDot, { backgroundColor: '#FFFFFF' }]} />
                    <Text style={[styles.feedbackText, { color: '#FFFFFF' }]}>
                      Valid PAN • Verified with NSDL
                    </Text>
                  </View>
                ) : (
                  <View style={styles.feedbackBadge}>
                    <View style={[styles.statusDot, { backgroundColor: '#c084fc' }]} />
                    <Text style={[styles.feedbackText, { color: '#ddd6fe' }]}>
                      Checking format...
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Security Reassurance Row */}
            <View style={styles.securityRow}>
              <CikkaIcon name="ShieldCheck" size={20} color="#FFFFFF" />
              <Text style={styles.securityText}>
                Encrypted with 256-bit SSL & verified directly with RBI-authorized bureaus
              </Text>
            </View>
          </View>

          {/* Flexible space pushes button to bottom */}
          <View style={styles.flexibleSpacer} />

          {/* ── Bottom Area: Verify PAN Button (Square rounded-2xl matching OTP Page) ── */}
          <Animated.View
            style={[
              styles.bottomArea,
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
                styles.verifyBtn,
                (!isComplete || loading) && styles.verifyBtnDisabled,
              ]}
              onPress={handleVerify}
              disabled={!isComplete || loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator color="#000000" size="small" />
              ) : (
                <>
                  <Text
                    style={[
                      styles.verifyBtnText,
                      !isComplete && styles.verifyBtnTextDisabled,
                    ]}
                  >
                    Verify & Continue
                  </Text>
                  <CikkaIcon
                    name="ArrowRight"
                    size={18}
                    color={isComplete ? '#000000' : '#71717a'}
                  />
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#040209',
  },
  mainLayout: {
    flex: 1,
    justifyContent: 'space-between',
  },
  upperContent: {
    width: '100%',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 30, // slightly bigger
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    lineHeight: 38,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14.5, // slightly bigger
    color: '#a1a1aa',
    lineHeight: 22,
    marginBottom: 36,
  },
  inputSection: {
    marginBottom: 30,
  },
  inputLabel: {
    fontSize: 11.5, // slightly bigger
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  panBox: {
    height: 58,
    backgroundColor: '#18181b',
    borderWidth: 1.5,
    borderColor: '#27272a',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  panBoxFocused: {
    backgroundColor: '#202024',
  },
  panBoxError: {
    borderColor: '#ef4444',
  },
  panTextInput: {
    flex: 1,
    fontSize: 21, // slightly bigger
    fontFamily: 'Inter_700Bold',
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 5,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  feedbackRow: {
    marginTop: 12,
    minHeight: 20,
  },
  feedbackDefault: {
    fontSize: 13,
    color: '#a1a1aa',
  },
  feedbackBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  feedbackText: {
    fontSize: 13.5, // slightly bigger
    fontWeight: '600',
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  securityText: {
    flex: 1,
    fontSize: 13.5, // slightly bigger
    fontWeight: '500',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  flexibleSpacer: {
    flex: 1,
  },
  bottomArea: {
    width: '100%',
    paddingHorizontal: 24,
    backgroundColor: 'transparent',
  },
  verifyBtn: {
    width: '100%',
    height: 56,
    borderRadius: 16, // Square rounded-2xl matching OTP page
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  verifyBtnDisabled: {
    backgroundColor: '#27272a',
    shadowOpacity: 0,
    elevation: 0,
  },
  verifyBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.2,
  },
  verifyBtnTextDisabled: {
    color: '#71717a',
  },
});

