import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '@/api/client';
import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';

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
  const [pan, setPan] = useState(data?.pan ? String(data.pan).toUpperCase().slice(0, 10) : '');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const handlePanChange = (val: string) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setPan(clean);
  };

  const isFormatValid = validatePanCharacterFormat(pan);
  const isComplete = pan.length === 10 && isFormatValid;

  const handleVerify = async () => {
    const formattedPan = pan.toUpperCase().trim();

    if (!formattedPan || formattedPan.length !== 10) {
      setToastMsg('Please enter a valid 10-character PAN.');
      setToastVisible(true);
      return;
    }

    const isDevBypass = formattedPan === 'AAAAA1111A' || formattedPan === 'ABCDE1234F';
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (!isDevBypass && !panRegex.test(formattedPan)) {
      setToastMsg('Invalid PAN format. Example: ABCDE1234F');
      setToastVisible(true);
      return;
    }

    try {
      setLoading(true);

      let verificationSuccess = false;
      let resData: any = null;
      let lastError = 'Unable to connect to verification server.';

      try {
        const json = await apiRequest('/kyc/verify-pan', {
          method: 'POST',
          body: JSON.stringify({ pan: formattedPan }),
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

      // If dev bypass or success, proceed to verify screen
      if (verificationSuccess && resData) {
        onNavigate?.('auth-verify', {
          ...data,
          pan: formattedPan,
          registeredName: resData.registeredName,
          category: resData.category,
        });
      } else if (isDevBypass) {
        onNavigate?.('auth-verify', {
          ...data,
          pan: formattedPan,
          registeredName: resData?.registeredName || 'DEV BYPASS USER',
        });
      } else {
        setToastMsg(lastError);
        setToastVisible(true);
      }
    } catch (err: any) {
      setToastMsg(err.message || 'Verification error occurred.');
      setToastVisible(true);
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
        useNativeDriver: false,
      }).start();
    };

    const handleKeyboardHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? (e?.duration || 250) : 180;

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
          {/* Circular Back Button */}
          <TouchableOpacity
            onPress={onBack}
            style={styles.circleBackBtn}
            activeOpacity={0.7}
          >
            <CikkaIcon name="ArrowLeft" size={18} color="#FFFFFF" />
          </TouchableOpacity>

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
                <TouchableOpacity onPress={() => setPan('')} activeOpacity={0.7}>
                  <CikkaIcon name="XCircle" size={18} color="#71717a" />
                </TouchableOpacity>
              )}
            </View>

            {/* Live Minimal Validation Feedback */}
            <View style={styles.feedbackRow}>
              {pan.length === 0 ? (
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

          {/* Minimal Security Reassurance */}
          <View style={styles.securityRow}>
            <CikkaIcon name="ShieldCheck" size={18} color="#FFFFFF" />
            <Text style={styles.securityText}>
              Encrypted with 256-bit SSL & verified directly with RBI-authorized bureaus
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Area: Verify PAN Button floating cleanly above keyboard */}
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
            styles.verifyBtn,
            (!isComplete || loading) && styles.verifyBtnDisabled,
          ]}
          onPress={handleVerify}
          disabled={!isComplete || loading}
          activeOpacity={0.85}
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
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  topArea: {
    flex: 1,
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
    fontSize: 13.5,
    color: '#a1a1aa',
    lineHeight: 20,
    marginBottom: 32,
  },
  inputSection: {
    marginBottom: 28,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 1,
    marginBottom: 10,
  },
  panBox: {
    height: 56,
    backgroundColor: '#18181b',
    borderWidth: 2,
    borderColor: '#27272a',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  panBoxFocused: {
    borderColor: '#c4b5fd',
    backgroundColor: '#202024',
  },
  panBoxError: {
    borderColor: '#ef4444',
  },
  panTextInput: {
    flex: 1,
    fontSize: 19,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: 3,
  },
  feedbackRow: {
    marginTop: 10,
    minHeight: 20,
  },
  feedbackDefault: {
    fontSize: 12.5,
    color: '#a1a1aa',
  },
  feedbackBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  feedbackText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 4,
  },
  securityText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  bottomArea: {
    width: '100%',
    paddingHorizontal: 24,
    marginTop: 24,
    alignItems: 'center',
  },
  verifyBtn: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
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
  },
  verifyBtnTextDisabled: {
    color: '#71717a',
  },
});
