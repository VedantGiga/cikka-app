import { CardShowcase } from '@/components/auth/CardShowcase';
import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  Modal,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { runTryAsync } from '@/utils/tryFlow';
import {
  captureInstallReferrerInviteCode,
  clearPendingInviteCode,
  getPendingInviteCode,
  sanitizeInviteCode,
  savePendingInviteCode,
} from '@/utils/deepLinks';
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
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Detect tablets/iPads by shortest edge so all phone layouts stay completely unchanged
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const estimatedSheetHeight = Math.max(350, Math.min(windowHeight || 844, 900) * 0.43);
  const estimatedTopHeight = windowHeight - estimatedSheetHeight + 44;
  const cardScale = isTablet
    ? Number(
      Math.max(
        1,
        Math.min(
          1.8,
          (windowWidth * 0.64) / 320,
          (estimatedTopHeight * 0.92) / 424
        )
      ).toFixed(2)
    )
    : 1;

  const [mobileNumber, setMobileNumber] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  // Optional referral code: pre-filled from an invite link or the Play Store install referrer,
  // or typed by the user (codes shared over WhatsApp/SMS).
  const [referralInput, setReferralInput] = useState('');
  const [showReferralInput, setShowReferralInput] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const fromInstall = await captureInstallReferrerInviteCode();
      const pending = (await getPendingInviteCode()) || fromInstall;
      if (alive && pending) {
        setReferralInput(sanitizeInviteCode(pending));
        setShowReferralInput(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  const [isFocused, setIsFocused] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [activeLegalModal, setActiveLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [isClosingLegal, setIsClosingLegal] = useState(false);
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [legalContentWidth, setLegalContentWidth] = useState(Math.max((SCREEN_WIDTH || 390) - 48, 260));
  const termsScrollRef = useRef<ScrollView>(null);
  const privacyScrollRef = useRef<ScrollView>(null);

  // Direct sequential system default permission asking popups on Welcome to Cikka screen
  useEffect(() => {
    let isMounted = true;

    const requestSequentialSystemPermissions = async () => {
      return await runTryAsync(async () => {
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
          } catch (e) { }
        }
      }, async (err) => {
        console.warn('[Permissions] Sequential error:', err);
      }, null);
    };

    requestSequentialSystemPermissions();

    return () => {
      isMounted = false;
    };
  }, []);

  // Animated values for smooth upward glide when keyboard appears
  const sheetTranslateY = useState(() => new Animated.Value(0))[0];
  const topSectionShift = useState(() => new Animated.Value(0))[0];
  const topSectionOpacity = useState(() => new Animated.Value(1))[0];

  // 3-part sequential entrance animation drivers (1: Cards -> 2: Welcome Sheet -> 3: Form Elements)
  const cardsEntranceAnim = useState(() => new Animated.Value(0))[0];
  const sheetEntranceAnim = useState(() => new Animated.Value(0))[0];
  const elementsEntranceAnim = useState(() => new Animated.Value(0))[0];

  // Run 3-part sequential entrance animation on screen load
  useEffect(() => {
    Animated.parallel([
      // Part 1: Cards section at the top comes in first
      Animated.timing(cardsEntranceAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      // Part 2: Welcome to Cikka popup / bottom sheet container comes in next
      Animated.timing(sheetEntranceAnim, {
        toValue: 1,
        duration: 400,
        delay: 55,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      // Part 3: Other elements (inputs, consent, CTA button) glide into position
      Animated.timing(elementsEntranceAnim, {
        toValue: 1,
        duration: 360,
        delay: 120,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Stage 1 interpolations (Cards conveyor)
  const cardsEntranceTranslateY = cardsEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-28, 0],
  });
  const cardsEntranceScale = cardsEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.93, 1],
  });
  const cardsEntranceOpacity = cardsEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  // Stage 2 interpolations (Welcome sheet container + heading)
  const sheetEntranceTranslateY = sheetEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [90, 0],
  });
  const sheetEntranceScale = sheetEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });
  const sheetEntranceOpacity = sheetEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  // Stage 3 interpolations (Other elements: inputs, consent, continue button)
  const elementsEntranceTranslateY = elementsEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });
  const elementsEntranceOpacity = elementsEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  // Composed values combining entrance transitions with keyboard responsiveness
  const combinedCardsTranslateY = Animated.add(cardsEntranceTranslateY, topSectionShift);
  const combinedCardsOpacity = Animated.multiply(cardsEntranceOpacity, topSectionOpacity);
  const combinedSheetTranslateY = Animated.add(sheetEntranceTranslateY, sheetTranslateY);

  // Legal Popups (Terms of Service & Privacy Policy) sheet, backdrop & tab animated values
  const legalBackdropAnim = useState(() => new Animated.Value(0))[0];
  const legalSheetAnim = useState(() => new Animated.Value(SCREEN_HEIGHT || 800))[0];
  const legalTabAnim = useState(() => new Animated.Value(0))[0];
  const legalSheetAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const legalTabAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const isClosingLegalRef = useRef(false);

  const openLegalModal = (type: 'terms' | 'privacy') => {
    Keyboard.dismiss();
    legalSheetAnimRef.current?.stop();
    legalTabAnimRef.current?.stop();
    isClosingLegalRef.current = false;
    setIsClosingLegal(false);

    legalBackdropAnim.setValue(0);
    legalSheetAnim.setValue(SCREEN_HEIGHT || 800);
    legalTabAnim.setValue(type === 'privacy' ? 1 : 0);
    setActiveLegalModal(type);

    requestAnimationFrame(() => {
      termsScrollRef.current?.scrollTo({ y: 0, animated: false });
      privacyScrollRef.current?.scrollTo({ y: 0, animated: false });

      legalSheetAnimRef.current = Animated.parallel([
        Animated.timing(legalBackdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(legalSheetAnim, {
          toValue: 0,
          damping: 26,
          mass: 0.78,
          stiffness: 270,
          useNativeDriver: true,
        }),
      ]);
      legalSheetAnimRef.current.start();
    });
  };

  const switchLegalTab = (type: 'terms' | 'privacy') => {
    if (type === activeLegalModal || isClosingLegalRef.current) return;
    setActiveLegalModal(type);
    legalTabAnimRef.current?.stop();
    legalTabAnimRef.current = Animated.spring(legalTabAnim, {
      toValue: type === 'privacy' ? 1 : 0,
      damping: 24,
      mass: 0.72,
      stiffness: 260,
      useNativeDriver: true,
    });
    legalTabAnimRef.current.start();
  };

  const closeLegalModal = () => {
    if (isClosingLegalRef.current) return;
    isClosingLegalRef.current = true;
    setIsClosingLegal(true);
    legalSheetAnimRef.current?.stop();

    legalSheetAnimRef.current = Animated.parallel([
      Animated.timing(legalBackdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(legalSheetAnim, {
        toValue: SCREEN_HEIGHT || 800,
        duration: 200,
        easing: Easing.bezier(0.32, 0, 0.67, 0),
        useNativeDriver: true,
      }),
    ]);
    legalSheetAnimRef.current.start(() => {
      setActiveLegalModal(null);
      setIsClosingLegal(false);
      isClosingLegalRef.current = false;
    });
  };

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
    let clean = raw.slice(0, 10);
    if (clean.length > 5) {
      clean = clean.slice(0, 5) + ' ' + clean.slice(5);
    }
    setMobileNumber(clean);
  };

  const clearInput = () => {
    setMobileNumber('');
  };

  const cleanDigits = mobileNumber.replace(/\D/g, '');
  const isPhoneValid = cleanDigits.length === 10;
  const isSubmitEnabled = isPhoneValid && consentChecked && !loading;

  const handleSubmit = () => {
    Keyboard.dismiss();
    if (!isSubmitEnabled) {
      return;
    }
    const code = sanitizeInviteCode(referralInput);
    if (code) {
      // Sent with OTP verification; the backend applies it only for brand-new users.
      savePendingInviteCode(code).catch(() => { });
    } else if (showReferralInput) {
      // User removed the pre-filled code — don't send it.
      clearPendingInviteCode().catch(() => { });
    }
    onNavigate?.('auth-otp', { phone: cleanDigits });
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
                transform: [
                  { translateY: combinedCardsTranslateY },
                  { scale: cardsEntranceScale },
                ],
                opacity: combinedCardsOpacity,
              },
            ]}
          >
            <CardShowcase cardScale={cardScale} />
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>

      {/* ── BOTTOM SHEET: TIGHT, ZERO-WASTE HIGH-CONTRAST LIGHT SURFACE MATCHING AUTH.HTML ── */}
      <Animated.View
        style={[
          styles.bottomSheet,
          {
            minHeight: Math.max(350, SCREEN_HEIGHT * 0.43),
            paddingBottom: Math.max(insets.bottom + 18, Platform.OS === 'android' ? 36 : 30),
            opacity: sheetEntranceOpacity,
            transform: [
              { translateY: combinedSheetTranslateY },
              { scale: sheetEntranceScale },
            ],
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

          {/* Part 2: Welcome to Cikka Header */}
          <Text style={styles.sheetTitle}>Welcome to Cikka</Text>
          <Text style={styles.sheetSubtitle}>Enter your mobile number to begin</Text>

          {/* ── PART 3: OTHER ELEMENTS (Input, Consent, CTA Button) ── */}
          <Animated.View
            style={[
              styles.elementsContainer,
              {
                opacity: elementsEntranceOpacity,
                transform: [{ translateY: elementsEntranceTranslateY }],
              },
            ]}
          >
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

            {/* Optional referral code (new users only) */}
            {showReferralInput ? (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>REFERRAL CODE (OPTIONAL)</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={[styles.textInput, styles.referralTextInput]}
                    value={referralInput}
                    onChangeText={(t) => setReferralInput(sanitizeInviteCode(t))}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={32}
                    placeholder="e.g. CI624401"
                    placeholderTextColor="#9ca3af"
                  />
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setShowReferralInput(true)}
                activeOpacity={0.7}
                style={styles.referralLinkBtn}
              >
                <Text style={styles.referralLinkText}>Have a referral code?</Text>
              </TouchableOpacity>
            )}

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
                Allow Cikka to verify my PAN and securely fetch my credit card details from RBI-authorized bureaus.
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
                      Continue & Get OTP
                    </Text>
                    <CikkaIcon
                      name="ArrowRight"
                      size={18}
                      color={isSubmitEnabled ? '#FFFFFF' : '#9ca3af'}
                    />
                  </>
                )}
              </TouchableOpacity>

              <Text style={styles.disclaimerText}>
                By continuing you agree to our{' '}
                <Text
                  style={styles.disclaimerLink}
                  onPress={() => openLegalModal('terms')}
                >
                  Terms
                </Text>{' '}
                and{' '}
                <Text
                  style={styles.disclaimerLink}
                  onPress={() => openLegalModal('privacy')}
                >
                  Privacy Policy
                </Text>
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </Animated.View>

      {/* Toast Alert */}
      <CikkaToastAlert
        visible={toastVisible}
        message={toastMsg}
        type="error"
        onDismiss={() => setToastVisible(false)}
      />

      {/* ── 2 DISTINCT LEGAL MODALS (TERMS OF SERVICE & PRIVACY POLICY) ── */}
      <Modal
        visible={activeLegalModal !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeLegalModal}
      >
        <View style={styles.modalOverlay}>
          <CikkaBlurBackdrop
            inModal
            opacityAnim={legalBackdropAnim}
            isClosing={isClosingLegal}
            darkness="rgba(8, 6, 16, 0.56)"
            blurIntensity={16}
            onPress={closeLegalModal}
          />

          <Animated.View
            style={[
              styles.modalSheet,
              {
                paddingBottom: Math.max(insets.bottom + 18, Platform.OS === 'android' ? 36 : 28),
                transform: [{ translateY: legalSheetAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
              locations={[0, 0.2, 0.42, 0.72]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            {/* Top Sheet Drag Indicator Pill */}
            <View style={styles.modalDragHandle} />

            {/* Segmented Switcher Pill with Smooth Sliding Indicator */}
            <View
              style={styles.legalSegmentWrap}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0) setSegmentWidth(w);
              }}
            >
              {segmentWidth > 8 && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.legalSegmentActivePill,
                    {
                      width: (segmentWidth - 8) / 2,
                      transform: [
                        {
                          translateX: legalTabAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, (segmentWidth - 8) / 2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              )}
              <TouchableOpacity
                style={styles.legalSegmentBtn}
                onPress={() => switchLegalTab('terms')}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.legalSegmentText,
                    activeLegalModal === 'terms' && styles.legalSegmentTextActive,
                  ]}
                >
                  Terms of Service
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.legalSegmentBtn}
                onPress={() => switchLegalTab('privacy')}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.legalSegmentText,
                    activeLegalModal === 'privacy' && styles.legalSegmentTextActive,
                  ]}
                >
                  Privacy Policy
                </Text>
              </TouchableOpacity>
            </View>

            {/* Modal Header (Constant height across both tabs to prevent layout jumps) */}
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.modalTitle}>
                  {activeLegalModal === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
                </Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>
                  {activeLegalModal === 'terms'
                    ? 'Cikka User Agreement & Platform Rules'
                    : 'How Cikka Collects & Protects Your Data'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeLegalModal}
                style={styles.modalCloseBtn}
                activeOpacity={0.75}
              >
                <CikkaIcon name="X" size={16} color="#334155" />
              </TouchableOpacity>
            </View>

            {/* Pre-mounted 2-Pane Sliding Pager for Glitch-Free Tab Switching */}
            <View
              style={styles.legalPagerViewport}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - legalContentWidth) > 1) {
                  setLegalContentWidth(w);
                }
              }}
            >
              <Animated.View
                style={[
                  styles.legalPagerTrack,
                  {
                    width: legalContentWidth * 2,
                    transform: [
                      {
                        translateX: legalTabAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, -legalContentWidth],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <ScrollView
                  ref={termsScrollRef}
                  style={[styles.legalScroll, { width: legalContentWidth }]}
                  contentContainerStyle={{ paddingBottom: 24 }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {/* ── TERMS OF SERVICE ── */}
                  <View style={styles.legalContentBody}>
                    <Text style={styles.legalDateBadge}>Last Updated: 31st March 2026</Text>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>1. Acceptance of Terms</Text>
                      <Text style={styles.modalText}>
                        By accessing or using Cikka, you agree to these Terms of Service.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>2. Eligibility</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>You must be at least 18 years old</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>You must provide accurate and complete information</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>3. Nature of Service</Text>
                      <Text style={[styles.modalText, { marginBottom: 6 }]}>
                        Cikka is a technology platform that facilitates:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Bill payments</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Financial transactions via UPI</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Rewards and benefits</Text>
                      </View>
                      <Text style={[styles.modalText, { marginTop: 6, fontFamily: 'Inter_500Medium', color: '#111827' }]}>
                        Cikka is not a bank, NBFC, or payment system operator.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>4. Payment Processing</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Payments are executed via UPI and third-party infrastructure providers</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Cikka acts as a facilitator only</Text>
                      </View>
                      <Text style={[styles.modalText, { marginTop: 6, marginBottom: 4 }]}>
                        We are not responsible for failures or delays caused by:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Banks</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>UPI networks</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Billers</Text>
                      </View>
                      <Text style={[styles.modalText, { marginTop: 6 }]}>
                        Users are responsible for verifying payment details before confirmation.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>5. Rewards (CI Points)</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>CI Points are not cash and have no fixed monetary value</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Value may vary and change at any time</Text>
                      </View>
                      <Text style={[styles.modalText, { marginTop: 6, marginBottom: 4 }]}>
                        Cikka may:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Modify reward rates</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Introduce limits or caps</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Expire or revoke points</Text>
                      </View>
                      <Text style={[styles.modalText, { marginTop: 6, marginBottom: 4 }]}>
                        Rewards may be withheld in cases of:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Fraud</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Abuse</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Suspicious activity</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>6. Refunds &amp; Cancellations</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Cikka handles refund requests for transactions initiated through the platform</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Refund approval is subject to verification</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Refunds are typically processed within 5-10 business days</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Certain transactions may not be eligible for refunds</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>7. User Responsibilities</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        You agree not to:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Use Cikka for illegal activities</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Attempt to exploit rewards or system vulnerabilities</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Provide false or misleading information</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>8. Account Suspension</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        Cikka may suspend or terminate accounts for:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Policy violations</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Fraudulent activity</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Legal or regulatory reasons</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>9. Limitation of Liability</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        Cikka is not liable for:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Indirect or consequential losses</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Payment delays or failures from external systems</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Changes in rewards value</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>10. Intellectual Property</Text>
                      <Text style={styles.modalText}>
                        All content, branding, and technology belong to Cikka and may not be used without permission.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>11. Modifications to Terms</Text>
                      <Text style={styles.modalText}>
                        We may update these Terms at any time. Continued use of the platform constitutes acceptance.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>12. Dispute Resolution</Text>
                      <Text style={styles.modalText}>
                        In case of disputes, users must contact Cikka support. Cikka will review and resolve issues at its discretion, subject to applicable laws.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>13. Governing Law</Text>
                      <Text style={styles.modalText}>
                        These Terms are governed by the laws of India.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>14. Contact</Text>
                      <Text style={[styles.modalText, { marginBottom: 6 }]}>
                        Email Support:
                      </Text>
                      <View style={styles.legalContactBox}>
                        <CikkaIcon name="Mail" size={16} color="#7C3AED" />
                        <Text style={styles.legalContactEmail}>support@cikka.club</Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>

                <ScrollView
                  ref={privacyScrollRef}
                  style={[styles.legalScroll, { width: legalContentWidth }]}
                  contentContainerStyle={{ paddingBottom: 24 }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {/* ── PRIVACY POLICY ── */}
                  <View style={styles.legalContentBody}>
                    <Text style={styles.legalDateBadge}>Last Updated: 31st March 2026</Text>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>1. Overview</Text>
                      <Text style={[styles.modalText, { marginBottom: 6 }]}>
                        Cikka (“we”, “our”, “us”) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our platform.
                      </Text>
                      <Text style={[styles.modalText, { fontFamily: 'Inter_500Medium', color: '#111827' }]}>
                        By using Cikka, you agree to the terms of this Privacy Policy.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>2. Information We Collect</Text>
                      <Text style={styles.legalSubTitle}>a. Personal Information</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Name</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Mobile number</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Email address</Text>
                      </View>

                      <Text style={styles.legalSubTitle}>b. Transaction Data</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Bill payment details</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Transaction amounts</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Payment status</Text>
                      </View>

                      <Text style={styles.legalSubTitle}>c. Device &amp; Usage Data</Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>IP address</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Device type</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>App/browser activity</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>3. Payment Information</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        Cikka does not store sensitive financial information such as:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Full card numbers</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>CVV</Text>
                      </View>
                      <Text style={[styles.modalText, { marginTop: 6 }]}>
                        All payments are processed via secure third-party payment infrastructure and UPI networks.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>4. How We Use Your Information</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        We use your data to:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Enable bill payments and transactions</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Process and manage CI Points and rewards</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Provide customer support</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Improve product experience</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Detect and prevent fraud</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>5. Data Sharing</Text>
                      <Text style={[styles.modalText, { marginBottom: 6, fontFamily: 'Inter_600SemiBold', color: '#111827' }]}>
                        We do not sell your personal data.
                      </Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        We may share information with:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Payment and infrastructure partners</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Bill payment systems (e.g., BBPS)</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Service providers (hosting, analytics)</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Legal authorities when required</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>6. Data Security</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        We implement industry-standard measures including:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Encrypted data transmission</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Secure infrastructure</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Access control mechanisms</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>7. Data Retention</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        We retain data only as long as necessary for:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Service delivery</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Legal and regulatory compliance</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>8. Your Rights</Text>
                      <Text style={[styles.modalText, { marginBottom: 4 }]}>
                        You may:
                      </Text>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Request access to your data</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Request account deletion</Text>
                      </View>
                      <View style={styles.legalBulletRow}>
                        <Text style={styles.legalBulletDot}>•</Text>
                        <Text style={styles.legalBulletText}>Opt out of non-essential communication</Text>
                      </View>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>9. Third-Party Services</Text>
                      <Text style={styles.modalText}>
                        Cikka may integrate with third-party services. We are not responsible for their privacy practices.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>10. Updates to This Policy</Text>
                      <Text style={styles.modalText}>
                        We may update this policy periodically. Continued use of Cikka means acceptance of updates.
                      </Text>
                    </View>

                    <View style={styles.legalSection}>
                      <Text style={styles.legalSectionTitle}>11. Contact Us</Text>
                      <Text style={[styles.modalText, { marginBottom: 6 }]}>
                        Email Support:
                      </Text>
                      <View style={styles.legalContactBox}>
                        <CikkaIcon name="Mail" size={16} color="#7C3AED" />
                        <Text style={styles.legalContactEmail}>support@cikka.club</Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              </Animated.View>
            </View>
          </Animated.View>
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
  elementsContainer: {
    width: '100%',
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
    fontFamily: 'Inter_400Regular',
    fontWeight: '400',
    fontSize: 16,
    color: '#111111',
    letterSpacing: 0.5,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  clearBtn: {
    paddingRight: 14,
  },
  referralTextInput: {
    paddingLeft: 14,
    letterSpacing: 1,
  },
  referralLinkBtn: {
    alignSelf: 'flex-start',
    marginTop: -4,
    marginBottom: 12,
    paddingVertical: 2,
  },
  referralLinkText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#7C3AED',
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
    backgroundColor: '#F3F3F6',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    height: Math.min(SCREEN_HEIGHT * 0.84, 720),
    maxHeight: '90%',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 20,
  },
  legalPagerViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  legalPagerTrack: {
    flex: 1,
    flexDirection: 'row',
  },
  legalScroll: {
    flexGrow: 0,
    height: '100%',
  },
  modalDragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  legalSegmentWrap: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    borderRadius: 11,
    padding: 4,
    marginBottom: 16,
  },
  legalSegmentActivePill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  legalSegmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    zIndex: 1,
  },
  legalSegmentText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#475569',
  },
  legalSegmentTextActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0F172A',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15, 23, 42, 0.08)',
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    color: '#0F172A',
    letterSpacing: -0.35,
  },
  modalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#475569',
    marginTop: 2,
  },
  legalContentBody: {
    paddingTop: 2,
  },
  legalSection: {
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15, 23, 42, 0.07)',
  },
  legalSectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    color: '#0F172A',
    letterSpacing: -0.15,
    marginBottom: 6,
  },
  legalDateBadge: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#475569',
    marginBottom: 16,
  },
  legalSubTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#1E293B',
    marginTop: 10,
    marginBottom: 4,
  },
  legalBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 5,
    paddingLeft: 2,
  },
  legalBulletDot: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 21,
  },
  legalBulletText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 21,
  },
  legalContactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
    marginBottom: 6,
  },
  legalContactEmail: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 21,
  },
  modalSecurityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  modalSecurityIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSecurityTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0F172A',
    marginBottom: 2,
  },
  modalSecuritySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
  },
});
