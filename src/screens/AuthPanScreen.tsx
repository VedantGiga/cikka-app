import { apiRequest } from '@/api/client';
import { CikkaIcon } from '@/components/CikkaComponents';
import { useAuth } from '@/context/AuthContext';
import {
  checkPanForm,
  PAN_ERROR_MESSAGES,
  PanErrorCode,
  parseDob,
} from '@/utils/panValidation';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { runTryAsync } from '@/utils/tryFlow';
export interface AuthPanScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type FieldKey = 'dob' | 'pan';

const TEST_BYPASS_PAN = 'AAAAA1111A';

/** Auto-inserts slashes: "15081998" -> "15/08/1998". */
function formatDobInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Live per-field errors while typing (the full rules run again on submit and on the server). */
function liveFieldErrors(values: Record<FieldKey, string>, touched: Record<FieldKey, boolean>) {
  const errors: Partial<Record<FieldKey, string>> = {};
  if (values.dob.length === 10) {
    const d = parseDob(values.dob);
    if (!d) errors.dob = PAN_ERROR_MESSAGES.DOB_INVALID;
    else {
      const r = checkPanForm({ dob: values.dob, pan: 'AAAPA1111A' });
      if (!r.ok && (r.errorCode === 'DOB_INVALID' || r.errorCode === 'DOB_UNDERAGE')) errors.dob = r.message;
    }
  } else if (touched.dob && values.dob.length > 0) {
    errors.dob = 'Use DD/MM/YYYY';
  }

  const pan = values.pan;
  if (pan.length === 10 && pan !== TEST_BYPASS_PAN) {
    const r = checkPanForm({ dob: '01/01/1990', pan });
    if (!r.ok && r.field === 'pan') errors.pan = r.message;
  } else if (touched.pan && pan.length > 0) {
    errors.pan = 'PAN must be 10 characters (e.g. ABCDE1234F)';
  }
  return errors;
}

export default function AuthPanScreen({ onNavigate, onBack, data }: AuthPanScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const isCompactTabletHeight = isTablet && windowHeight < 850;
  const isWideTablet = isTablet && windowWidth >= 860;
  const { updateUserProfile } = useAuth();

  const [values, setValues] = useState<Record<FieldKey, string>>({
    dob: data?.dob ? String(data.dob) : '',
    pan: data?.pan ? String(data.pan).toUpperCase().slice(0, 10) : '',
  });
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>({ dob: false, pan: false });
  const [focusedField, setFocusedField] = useState<FieldKey | null>(null);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<{ field: FieldKey | null; message: string } | null>(null);

  const dobRef = useRef<TextInput>(null);
  const panRef = useRef<TextInput>(null);

  const setField = (field: FieldKey, raw: string) => {
    let next = raw;
    if (field === 'dob') next = formatDobInput(raw);
    if (field === 'pan') next = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setValues((prev) => ({ ...prev, [field]: next }));
    setServerError(null);
  };

  const markTouched = (field: FieldKey) => setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));

  const fieldErrors = liveFieldErrors(values, touched);
  const fullCheck = checkPanForm(values);
  const bothEntered = values.pan.length === 10 && values.dob.length === 10;
  const isComplete = bothEntered && (fullCheck.ok || values.pan === TEST_BYPASS_PAN);

  const errorFor = (field: FieldKey): string | undefined =>
    serverError && serverError.field === field ? serverError.message : fieldErrors[field];

  const handleVerify = async () => {
    Keyboard.dismiss();
    setTouched({ dob: true, pan: true });

    // Testing bypass: PAN AAAAA1111A skips every check and the network call.
    if (values.pan === TEST_BYPASS_PAN) {
      updateUserProfile({ panNumber: values.pan, panVerified: true });
      onNavigate?.('auth-verify', { ...data, pan: values.pan, category: 'INDIVIDUAL' });
      return;
    }

    const checked = checkPanForm(values);
    if (!checked.ok) {
      setServerError({ field: checked.field === 'dob' ? 'dob' : 'pan', message: checked.message });
      return;
    }

    setLoading(true);
    setServerError(null);
    return await runTryAsync(async () => {
      // PAN + DOB only. The full name is taken later from the first card's bill fetch.
      const res = await apiRequest<any>('/kyc/submit-pan', {
        method: 'POST',
        body: JSON.stringify({ dob: values.dob, pan: checked.value.pan }),
      });
      const saved = res?.data || res;

      updateUserProfile({
        ...(saved?.name ? { name: saved.name } : {}),
        panNumber: checked.value.pan,
        panVerified: true,
      });

      onNavigate?.('auth-verify', {
        ...data,
        pan: checked.value.pan,
        panMasked: saved?.panMasked,
        category: 'INDIVIDUAL',
      });
    }, async (err: any) => {
      const message: string = err?.message || 'Unable to verify PAN right now. Please try again.';
      const code = (Object.keys(PAN_ERROR_MESSAGES) as PanErrorCode[]).find((k) => PAN_ERROR_MESSAGES[k] === message);
      const field: FieldKey | null =
        code === 'DOB_INVALID' || code === 'DOB_UNDERAGE' ? 'dob' : code ? 'pan' : null;
      setServerError({ field, message });
    }, async () => {
      setLoading(false);
    });
  };

  // Keyboard elevation animation for Verify button
  const keyboardShiftAnim = useState(() => new Animated.Value(0))[0];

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

  const baseBottomPadding = isTablet
    ? Math.max(insets.bottom + 28, isCompactTabletHeight ? 28 : 48)
    : Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);


  const renderField = (
    field: FieldKey,
    label: string,
    input: React.ReactNode,
    hint?: string,
  ) => {
    const err = errorFor(field);
    return (
      <View style={[styles.fieldBlock, isTablet && styles.fieldBlockTablet]}>
        <Text style={[styles.inputLabel, isTablet && styles.inputLabelTablet]}>{label}</Text>
        <View
          style={[
            styles.fieldBox,
            isTablet && styles.panBoxTablet,
            focusedField === field && styles.panBoxFocused,
            !!err && styles.panBoxError,
          ]}
        >
          {input}
        </View>
        {err ? (
          <View style={[styles.feedbackBadge, styles.fieldFeedback]}>
            <View style={[styles.statusDot, isTablet && styles.statusDotTablet, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.feedbackText, styles.fieldErrorText, isTablet && styles.feedbackTextTablet]}>{err}</Text>
          </View>
        ) : hint ? (
          <Text style={[styles.fieldHint, isTablet && styles.feedbackDefaultTablet]}>{hint}</Text>
        ) : null}
      </View>
    );
  };

  const inputCommon = {
    editable: !loading,
    placeholderTextColor: '#52525b',
  } as const;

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

      <View style={styles.mainLayout}>
        <ScrollView
          style={styles.flexibleSpacer}
          contentContainerStyle={{
            paddingTop: isTablet ? insets.top + (isCompactTabletHeight ? 42 : 72) : insets.top + 28,
            paddingBottom: 140,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.upperContent, isTablet && styles.upperContentTablet]}>
            <Text
              style={[
                styles.title,
                isTablet && (isCompactTabletHeight ? styles.titleTabletCompact : styles.titleTablet),
              ]}
            >
              Verify your PAN
            </Text>
            <Text
              style={[
                styles.subtitle,
                isTablet && (isCompactTabletHeight ? styles.subtitleTabletCompact : styles.subtitleTablet),
                isTablet && { fontSize: isWideTablet ? 19.5 : 17 },
              ]}
            >
              Enter your PAN and date of birth
            </Text>

            {renderField(
              'pan',
              'PAN NUMBER',
              <>
                <TextInput
                  {...inputCommon}
                  ref={panRef}
                  style={[styles.panTextInput, isTablet && styles.panTextInputTablet]}
                  value={values.pan}
                  onChangeText={(t) => setField('pan', t)}
                  maxLength={10}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="ABCDE1234F"
                  returnKeyType="next"
                  onSubmitEditing={() => dobRef.current?.focus()}
                  onFocus={() => setFocusedField('pan')}
                  onBlur={() => {
                    setFocusedField(null);
                    markTouched('pan');
                  }}
                />
                {values.pan.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setField('pan', '')}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <CikkaIcon name="XCircle" size={isTablet ? 24 : 20} color="#71717a" />
                  </TouchableOpacity>
                )}
              </>,
            )}

            {renderField(
              'dob',
              'DATE OF BIRTH',
              <TextInput
                {...inputCommon}
                ref={dobRef}
                style={[styles.textInput, styles.dobInput, isTablet && styles.textInputTablet]}
                value={values.dob}
                onChangeText={(t) => setField('dob', t)}
                placeholder="DD/MM/YYYY"
                keyboardType="number-pad"
                maxLength={10}
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (isComplete) handleVerify();
                }}
                onFocus={() => setFocusedField('dob')}
                onBlur={() => {
                  setFocusedField(null);
                  markTouched('dob');
                }}
              />,
            )}

            {serverError && !serverError.field ? (
              <View style={[styles.feedbackBadge, styles.readyRow]}>
                <View style={[styles.statusDot, isTablet && styles.statusDotTablet, { backgroundColor: '#ef4444' }]} />
                <Text style={[styles.feedbackText, styles.fieldErrorText, isTablet && styles.feedbackTextTablet]}>
                  {serverError.message}
                </Text>
              </View>
            ) : null}

            {/* Security Reassurance Row */}
            <View style={[styles.securityRow, isTablet && styles.securityRowTablet]}>
              <CikkaIcon name="ShieldCheck" size={isTablet ? 26 : 20} color="#FFFFFF" />
              <Text
                style={[
                  styles.securityText,
                  isTablet && styles.securityTextTablet,
                  isTablet && { fontSize: isWideTablet ? 18.5 : 16.5 },
                ]}
              >
                Your PAN is encrypted and stored securely
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* ── Bottom Area: Verify PAN Button ── */}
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
              styles.verifyBtn,
              isTablet && (isCompactTabletHeight ? styles.verifyBtnTabletCompact : styles.verifyBtnTablet),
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
                    isTablet && (isCompactTabletHeight ? styles.verifyBtnTextTabletCompact : styles.verifyBtnTextTablet),
                    !isComplete && styles.verifyBtnTextDisabled,
                  ]}
                >
                  Verify & Continue
                </Text>
                <CikkaIcon
                  name="ArrowRight"
                  size={isTablet ? (isCompactTabletHeight ? 20 : 22) : 18}
                  color={isComplete ? '#000000' : '#71717a'}
                />
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>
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
  // Tablet / iPad / Laptop responsive overrides (mobile styles above unchanged)
  upperContentTablet: {
    maxWidth: 920,
    alignSelf: 'center',
    paddingHorizontal: 36,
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
    fontSize: 19.5,
    lineHeight: 28,
    marginBottom: 44,
  },
  subtitleTabletCompact: {
    fontSize: 17.5,
    lineHeight: 26,
    marginBottom: 34,
  },
  inputSectionTablet: {
    marginBottom: 36,
  },
  inputLabelTablet: {
    fontSize: 15,
    letterSpacing: 1.0,
    marginBottom: 14,
  },
  panBoxTablet: {
    height: 78,
    borderRadius: 20,
    paddingHorizontal: 24,
  },
  panTextInputTablet: {
    fontSize: 30,
    letterSpacing: 9,
  },
  feedbackRowTablet: {
    marginTop: 16,
    minHeight: 26,
  },
  feedbackDefaultTablet: {
    fontSize: 17,
  },
  statusDotTablet: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  feedbackTextTablet: {
    fontSize: 17,
  },
  securityRowTablet: {
    gap: 14,
    marginTop: 12,
  },
  securityTextTablet: {
    fontSize: 18,
    lineHeight: 26,
  },
  bottomAreaTablet: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  verifyBtnTablet: {
    maxWidth: 480,
    alignSelf: 'center',
    height: 66,
    borderRadius: 22,
    gap: 10,
  },
  verifyBtnTabletCompact: {
    maxWidth: 480,
    alignSelf: 'center',
    height: 60,
    borderRadius: 20,
    gap: 10,
  },
  verifyBtnTextTablet: {
    fontSize: 19,
  },
  verifyBtnTextTabletCompact: {
    fontSize: 17,
  },
  // ── PAN form fields ──
  fieldBlock: {
    marginBottom: 18,
  },
  fieldBlockTablet: {
    marginBottom: 24,
  },
  fieldBox: {
    height: 58,
    backgroundColor: '#18181b',
    borderWidth: 1.5,
    borderColor: '#27272a',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  textInput: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  textInputTablet: {
    fontSize: 22,
  },
  dobInput: {
    letterSpacing: 2,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 12,
  },
  nameCol: {
    flex: 1,
  },
  nameHelper: {
    fontSize: 12.5,
    color: '#a1a1aa',
    lineHeight: 18,
    marginTop: -8,
    marginBottom: 18,
  },
  fieldFeedback: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
  fieldErrorText: {
    flex: 1,
    color: '#f87171',
    fontSize: 12.5,
    lineHeight: 17,
  },
  fieldHint: {
    marginTop: 8,
    fontSize: 12.5,
    color: '#71717a',
    lineHeight: 17,
  },
  readyRow: {
    marginTop: 2,
    marginBottom: 18,
  },
});
