import { createBillpaySession } from '@/api/billpay';
import { BANK_IMAGE_MAP, BankItem, BankPickerModal, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { CardDuplicateModal } from '@/components/pay/CardDuplicateModal';
import { HeadlessSetuBillFetcher, type FetchedBillData } from '@/components/pay/HeadlessSetuBillFetcher';
import { ReflectingAnimationModal } from '@/components/pay/ReflectingAnimationModal';
import { getBillerForBank, getCardBillParams } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { isDuplicateCard, useCards } from '@/context/CardContext';
import { parseIndianBankDate } from '@/utils/dateParser';
import { AUTH_STORAGE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ChevronRight, CreditCard, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  Vibration,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const CARD_WIDTH = Math.min(312, SCREEN_WIDTH - 44);
const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586); // Exact ISO/IEC 7810 ID-1 standard ratio

export interface OnboardingCardScreenProps {
  onSuccess?: (cardholderName?: string) => void;
  registeredName?: string;
  phone?: string;
}

export default function OnboardingCardScreen({
  onSuccess,
  registeredName,
  phone,
}: OnboardingCardScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const isCompactTabletHeight = isTablet && windowHeight < 850;
  const cardWidth = isTablet
    ? (isCompactTabletHeight
        ? Math.min(460, Math.round(windowWidth * 0.55))
        : Math.min(560, Math.round(windowWidth * 0.72)))
    : Math.min(312, Math.min(windowWidth || 390, 440) - 44);
  const cardHeight = Math.round(cardWidth / 1.586);

  const topPadding = isTablet
    ? Math.max(insets.top, 24) + (isCompactTabletHeight ? 24 : 44)
    : Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20) + 8;
  const bottomPadding = isTablet
    ? Math.max(insets.bottom, isCompactTabletHeight ? 28 : 40)
    : Math.max(insets.bottom, 24);
  const { cards, addCard } = useCards();
  const { user, updateUserProfile } = useAuth();

  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
  const [cardModalType, setCardModalType] = useState<'duplicate' | 'not_found'>('duplicate');
  const [reflectingModalVisible, setReflectingModalVisible] = useState(false);

  // Form input states (defaults to empty with sleek placeholders so focus never jumps)
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  // Extract clean cardholder name from verified PAN or default to CIKKA MEMBER
  const getInitialName = () => {
    const raw = registeredName || user?.name || '';
    if (raw && !raw.toLowerCase().includes('sujal') && raw.toUpperCase() !== 'DEV') {
      return raw.trim().toUpperCase();
    }
    return 'CIKKA MEMBER';
  };

  const [cardholder, setCardholder] = useState(getInitialName());
  const [focusedField, setFocusedField] = useState<'last4' | 'expiry' | 'cvv' | 'cardholder' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingBill, setIsFetchingBill] = useState(false);
  const [proxySessionUrl, setProxySessionUrl] = useState<string | null>(null);
  const [resolvedPhone, setResolvedPhone] = useState<string>(() => {
    const raw = phone || user?.phone || '';
    return raw.replace(/\D/g, '').slice(-10);
  });
  const hasCompletedLinkingRef = useRef(false);
  const safetyTimerRef = useRef<any>(null);
  const cardAddedReadyRef = useRef(false);
  const pendingCardholderRef = useRef<string | undefined>(undefined);
  const animationCompletedRef = useRef(false);
  const cancelledByUserRef = useRef(false);

  useEffect(() => {
    let p = (phone || user?.phone || '').replace(/\D/g, '').slice(-10);
    if (p) {
      setResolvedPhone(p);
    } else {
      AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE)
        .then((raw) => {
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.phone) {
              setResolvedPhone(String(parsed.phone).replace(/\D/g, '').slice(-10));
            }
          }
        })
        .catch(() => { });
    }
  }, [phone, user?.phone]);

  useEffect(() => {
    return () => {
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
    };
  }, []);

  // Keyboard avoidance: responsive scale & lift so all fields, CTA button, and PCI-DSS notice stay fully visible
  const scrollViewRef = useRef<ScrollView>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const keyboardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const onKeyboardShow = (e: any) => {
      const height = e?.endCoordinates?.height || 280;
      setKeyboardHeight(height);
      if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsKeyboardOpen(true);
      Animated.timing(keyboardAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    const onKeyboardHide = () => {
      if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsKeyboardOpen(false);
      setKeyboardHeight(0);
      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    };

    const subShow1 = Keyboard.addListener('keyboardWillShow', onKeyboardShow);
    const subShow2 = Keyboard.addListener('keyboardDidShow', onKeyboardShow);
    const subHide1 = Keyboard.addListener('keyboardWillHide', onKeyboardHide);
    const subHide2 = Keyboard.addListener('keyboardDidHide', onKeyboardHide);

    return () => {
      subShow1.remove();
      subShow2.remove();
      subHide1.remove();
      subHide2.remove();
    };
  }, []);

  const handleFieldFocus = (field: 'last4' | 'expiry' | 'cvv' | 'cardholder') => {
    setFocusedField(field);
    setTimeout(() => {
      if (field === 'cardholder') {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      } else if (field === 'expiry' || field === 'cvv') {
        scrollViewRef.current?.scrollTo({ y: 70, animated: true });
      } else if (field === 'last4') {
        scrollViewRef.current?.scrollTo({ y: 35, animated: true });
      }
    }, 120);
  };

  // 3D floating and metallic sheen physics engine
  const floatAnim = useRef(new Animated.Value(0)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;
  const entranceAnim = useRef(new Animated.Value(0)).current;

  // Staged entrance animation
  useEffect(() => {
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 550,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();

    // Subtle 3D float
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Metallic sheen sweep
    Animated.loop(
      Animated.sequence([
        Animated.delay(1200),
        Animated.timing(sheenAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    ).start();
  }, []);

  const last4InputRef = useRef<TextInput>(null);
  const expiryRef = useRef<TextInput>(null);
  const cvvRef = useRef<TextInput>(null);
  const cardholderRef = useRef<TextInput>(null);

  const handleLast4Change = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    setLast4(cleaned);
  };

  const handleExpiryChange = (val: string) => {
    let cleaned = val.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    // Only auto-advance when user actively completes 5 chars (MM/YY)
    const shouldAdvance = cleaned.length === 5 && expiry.length < 5;
    setExpiry(cleaned);
    if (shouldAdvance) {
      cvvRef.current?.focus();
    }
  };

  const handleCvvChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    setCvv(cleaned);
    if (cleaned.length >= 3 && selectedBank.network !== 'AMEX') {
      cardholderRef.current?.focus();
    } else if (cleaned.length === 4) {
      cardholderRef.current?.focus();
    }
  };

  const finishCardAddition = async (billData?: FetchedBillData) => {
    if (hasCompletedLinkingRef.current) return;
    hasCompletedLinkingRef.current = true;

    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    setProxySessionUrl(null);
    setIsFetchingBill(false);
    setIsSubmitting(false);

    try {
      Vibration.vibrate([25, 30, 25]);
    } catch (e) { }

    let formattedDue = '₹0.00';
    let formattedMinDue = '₹0.00';
    let parsedDueDate = new Date();
    parsedDueDate.setDate(parsedDueDate.getDate() + 25);
    let dueText = 'in 25 days';

    if (billData?.billAmount) {
      let cleanAmt = String(billData.billAmount).replace(/₹/g, '').replace(/,/g, '').trim();
      let numAmt = parseFloat(cleanAmt);

      // Guard: If an unscaled paise integer was passed (e.g. 2659876 without a decimal point)
      if (/^[0-9]+$/.test(cleanAmt) && !cleanAmt.includes('.') && numAmt > 10000) {
        numAmt = numAmt / 100;
        cleanAmt = numAmt.toFixed(2);
      }

      if (!isNaN(numAmt) && numAmt > 0) {
        formattedDue = `₹${numAmt.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;
      } else if (cleanAmt) {
        formattedDue = cleanAmt.startsWith('₹') ? cleanAmt : `₹${cleanAmt}`;
      }

      if (billData.minDue) {
        let cleanMin = String(billData.minDue).replace(/₹/g, '').replace(/,/g, '').trim();
        let numMin = parseFloat(cleanMin);

        // Guard: If minDue was also in paise and exceeds numAmt
        if (!isNaN(numMin) && !isNaN(numAmt) && numMin > numAmt && /^[0-9]+$/.test(cleanMin)) {
          numMin = numMin / 100;
          cleanMin = numMin.toFixed(2);
        }

        if (!isNaN(numMin) && numMin > 0) {
          formattedMinDue = `₹${numMin.toLocaleString('en-IN', {
            minimumFractionDigits: numMin % 1 !== 0 ? 2 : 0,
            maximumFractionDigits: 2,
          })}`;
        } else if (cleanMin) {
          formattedMinDue = cleanMin.startsWith('₹') ? cleanMin : `₹${cleanMin}`;
        }
      }

      if (billData.dueDate) {
        const d = parseIndianBankDate(billData.dueDate);
        if (d && !isNaN(d.getTime())) {
          parsedDueDate = d;
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const target = new Date(d);
          target.setHours(0, 0, 0, 0);
          const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays > 1) {
            dueText = `in ${diffDays} days`;
          } else if (diffDays === 1) {
            dueText = 'Due tomorrow';
          } else if (diffDays === 0) {
            dueText = 'Due today';
          } else if (diffDays < 0) {
            dueText = `${Math.abs(diffDays)} days overdue`;
          }
        } else {
          dueText = billData.dueDate;
        }
      }
    }

    const finalCardholder = (billData?.customerName || cardholder || 'CIKKA MEMBER').toUpperCase();

    try {
      await addCard({
        name: selectedBank.name,
        bankName: selectedBank.name,
        last4: (last4 || '4820').replace(/\D/g, '').slice(-4),
        expiry: expiry || '12/28',
        cardholder: finalCardholder,
        network: (selectedBank.network.toLowerCase() as any) || 'visa',
        gradient: [selectedBank.bgGradient[0], selectedBank.bgGradient[2]],
        color: selectedBank.bgGradient[1],
        dueAmount: formattedDue,
        minDue: formattedMinDue,
        dueDate: parsedDueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        dueText,
        dueDay: parsedDueDate.getDate(),
        dueMonthIdx: parsedDueDate.getMonth(),
        dueYear: parsedDueDate.getFullYear(),
        balance: formattedDue,
        bankType: (selectedBank.id as any) || 'other',
      });
    } catch (e: any) {
      if (e?.code === 'CARD_ALREADY_EXISTS') {
        setIsSubmitting(false);
        setIsFetchingBill(false);
        setReflectingModalVisible(false);
        setCardModalType('duplicate');
        setDuplicateModalVisible(true);
        return;
      }
      console.warn('[OnboardingCard] Card submission error:', e);
    }

    if (finalCardholder && finalCardholder !== 'CIKKA MEMBER' && !finalCardholder.toLowerCase().includes('sujal')) {
      try {
        updateUserProfile({ name: finalCardholder });
      } catch (e) { }
    }

    if (cancelledByUserRef.current) return;

    pendingCardholderRef.current = finalCardholder;
    cardAddedReadyRef.current = true;
    if (animationCompletedRef.current) {
      setReflectingModalVisible(false);
      onSuccess?.(finalCardholder);
    }
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (isSubmitting || isFetchingBill) return;
    hasCompletedLinkingRef.current = false;
    cardAddedReadyRef.current = false;
    pendingCardholderRef.current = undefined;
    animationCompletedRef.current = false;
    cancelledByUserRef.current = false;
    setIsSubmitting(true);
    setIsFetchingBill(true);

    try {
      Vibration.vibrate([20, 30, 20]);
    } catch (e) { }

    const bankMeta = getBillerForBank(selectedBank.id);
    const cleanLast4 = (last4 || '4820').replace(/\D/g, '').slice(-4);

    if (isDuplicateCard(cards, selectedBank.name, cleanLast4, selectedBank.id)) {
      setIsSubmitting(false);
      setIsFetchingBill(false);
      setReflectingModalVisible(false);
      setCardModalType('duplicate');
      setDuplicateModalVisible(true);
      return;
    }

    setReflectingModalVisible(true);

    let phoneToUse = (resolvedPhone || phone || user?.phone || '').replace(/\D/g, '').slice(-10);
    if (!phoneToUse) {
      try {
        const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.phone) {
            phoneToUse = String(parsed.phone).replace(/\D/g, '').slice(-10);
          }
        }
      } catch (e) { }
    }
    if (phoneToUse && phoneToUse !== resolvedPhone) {
      setResolvedPhone(phoneToUse);
    }

    console.log(`[OnboardingCard] Starting headless Setu proxy fetch for ${selectedBank.name} (${bankMeta.billerId}), phone: ${phoneToUse ? '***' + phoneToUse.slice(-4) : 'none'}, last4: ${cleanLast4}`);

    try {
      let session: { link: string; sessionId: string } | null = null;

      try {
        session = await createBillpaySession({
          categoryName: 'Credit Card',
          billerId: bankMeta.billerId,
        });
      } catch (firstErr: any) {
        console.warn('[OnboardingCard] Specific biller session failed, retrying category session:', firstErr?.message);
        try {
          session = await createBillpaySession({ categoryName: 'Credit Card' });
        } catch (secondErr: any) {
          console.warn('[OnboardingCard] Category session failed, trying generic session:', secondErr?.message);
          try {
            session = await createBillpaySession({});
          } catch (thirdErr: any) {
            console.warn('[OnboardingCard] All BBPS session endpoints unavailable:', thirdErr?.message);
          }
        }
      }

      if (session?.link) {
        console.log('[OnboardingCard] Proxy session active, mounting headless Setu WebView:', session.link);
        setProxySessionUrl(session.link);

        // Safety fallback timer: resolve within 10s so onboarding continues right after animation finishes
        if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = setTimeout(() => {
          if (!hasCompletedLinkingRef.current) {
            console.warn('[OnboardingCard] Proxy session timeout after 10s - continuing onboarding flow');
            handleCardFetchError('TIMEOUT');
          }
        }, 10000);
      } else {
        handleCardFetchError('NO_SESSION');
      }
    } catch (err: any) {
      console.warn('[OnboardingCard] Fetch setup error:', err?.message);
      handleCardFetchError('FLOW_ERROR');
    }
  };

  const handleCardFetchError = (reason?: string) => {
    console.warn('[OnboardingCard] Card fetch fallback -> continuing onboarding after animation:', reason);
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (cancelledByUserRef.current) return;
    finishCardAddition();
  };

  const handleCloseReflectingModal = () => {
    cancelledByUserRef.current = true;
    setReflectingModalVisible(false);
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    hasCompletedLinkingRef.current = false;
    cardAddedReadyRef.current = false;
    pendingCardholderRef.current = undefined;
    animationCompletedRef.current = false;
    setProxySessionUrl(null);
    setIsSubmitting(false);
    setIsFetchingBill(false);
  };

  const handleReflectingAnimationComplete = () => {
    if (cancelledByUserRef.current) return;
    animationCompletedRef.current = true;
    if (cardAddedReadyRef.current) {
      setReflectingModalVisible(false);
      onSuccess?.(pendingCardholderRef.current);
    }
  };

  // Interpolated float transforms
  const cardFloatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const cardTilt = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '0.7deg'],
  });

  // Dynamic keyboard responsive transforms: both header and card scale down in sync with clear separation
  const cardKeyboardScale = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.65],
  });
  const cardKeyboardShiftY = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });
  const headerKeyboardScale = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });
  const headerKeyboardShiftY = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  // Metallic sheen sweep
  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-cardWidth, cardWidth * 1.5],
  });
  const sheenOpacity = sheenAnim.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 0.16, 0.12, 0],
  });

  const headerOpacity = entranceAnim;
  const headerTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
  });

  const cardOpacity = entranceAnim;
  const cardScale = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.93, 1],
  });

  const formTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Atmospheric ambient glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="bgGlow"
              cx="50%"
              cy="15%"
              rx="90%"
              ry="70%"
              r="90%"
              fx="50%"
              fy="15%"
            >
              <Stop offset="0%" stopColor="#1E1430" stopOpacity={0.7} />
              <Stop offset="50%" stopColor="#110D1D" stopOpacity={0.4} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#bgGlow)" />
        </Svg>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
            {
              paddingTop: isKeyboardOpen ? Math.max(insets.top, 16) + 4 : topPadding,
              paddingBottom: isKeyboardOpen
                ? (Platform.OS === 'ios' ? 40 : Math.max(keyboardHeight * 0.45, 60))
                : bottomPadding + 28,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Title with smooth animation synced to keyboard */}
          <Animated.View
            style={[
              isKeyboardOpen ? styles.headerWrapCompact : styles.headerWrap,
              isTablet && (isKeyboardOpen ? styles.headerWrapCompact : styles.headerWrapTablet),
              {
                opacity: headerOpacity,
                transform: [
                  { translateY: Animated.add(headerTranslateY, headerKeyboardShiftY) },
                  { scale: headerKeyboardScale },
                ],
              },
            ]}
          >
            <Text
              style={[
                styles.title,
                isTablet && (isCompactTabletHeight ? styles.titleTabletCompact : styles.titleTablet),
              ]}
            >
              Add your first card on Cikka
            </Text>
            <Text
              style={[
                styles.subtitle,
                isTablet && (isCompactTabletHeight ? styles.subtitleTabletCompact : styles.subtitleTablet),
                isKeyboardOpen && styles.subtitleCompact,
              ]}
            >
              Used solely to manage your cards, due reminders, and bill payments
            </Text>
          </Animated.View>

          {/* Interactive Floating Card Preview - stays in view, scales gracefully in place (zoom out) */}
          <Animated.View
            style={[
              isKeyboardOpen ? styles.cardStageCompact : styles.cardStage,
              isTablet && {
                marginVertical: isCompactTabletHeight ? 12 : 18,
                height: isKeyboardOpen ? Math.round(cardHeight * 0.65) + 20 : cardHeight + 18,
              },
              {
                opacity: cardOpacity,
                transform: [
                  { scale: Animated.multiply(cardScale, cardKeyboardScale) },
                  { translateY: Animated.add(cardFloatY, cardKeyboardShiftY) },
                  { rotateZ: cardTilt },
                ],
              },
            ]}
          >
            <View
              style={[
                styles.liveCard,
                isTablet && styles.liveCardTablet,
                { width: cardWidth, height: cardHeight },
              ]}
            >
              {/* Dynamic Bank Gradient Surface */}
              <LinearGradient
                colors={selectedBank.bgGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Dynamic Metallic Sheen */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.cardSheenSweep,
                  {
                    opacity: sheenOpacity,
                    transform: [{ translateX: sheenTranslateX }, { skewX: '-20deg' }],
                  },
                ]}
              />

              {/* Row 1: Selected Bank Logo + Name + Contactless Wave */}
              <View style={styles.cardRow1}>
                <View style={styles.cardBankWrap}>
                  <View style={[styles.cardLogoBox, isTablet && styles.cardLogoBoxTablet]}>
                    {selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id] ? (
                      <Image
                        source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                        style={[styles.cardLogoImg, isTablet && styles.cardLogoImgTablet]}
                        resizeMode="contain"
                      />
                    ) : (
                      selectedBank.logoComponent || <CreditCard size={isTablet ? 26 : 18} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={[styles.cardBankName, isTablet && styles.cardBankNameTablet]} numberOfLines={1}>
                    {selectedBank.name}
                  </Text>
                </View>

                {/* Contactless Wave 3-Arc SVG */}
                <Svg
                  width={isTablet ? 26 : 18}
                  height={isTablet ? 26 : 18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="rgba(255,255,255,0.7)"
                  strokeWidth={2}
                >
                  <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                  <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                  <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                </Svg>
              </View>

              {/* Row 2: Authentic EMV Smart Chip */}
              <View style={styles.cardChipRow}>
                <LinearGradient
                  colors={['#f5dfa3', '#d4af37', '#9c7810']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.emvChip, isTablet && styles.emvChipTablet]}
                >
                  <View style={styles.chipInner}>
                    <View style={styles.chipLineH} />
                    <View style={styles.chipLineV1} />
                    <View style={styles.chipLineV2} />
                    <View style={styles.chipCenterCircle} />
                  </View>
                </LinearGradient>
              </View>

              {/* Row 3: Masked Card Number */}
              <View style={styles.cardNumberRow}>
                <Text style={[styles.cardNumberText, isTablet && styles.cardNumberTextTablet]}>
                  •••• •••• •••• {last4 ? last4.padEnd(4, '•').slice(0, 4) : '4820'}
                </Text>
              </View>

              {/* Row 4: Cardholder & Expiry */}
              <View style={styles.cardRow4}>
                <View style={styles.cardMetaBlock}>
                  <Text style={[styles.cardMetaLabel, isTablet && styles.cardMetaLabelTablet]}>CARDHOLDER</Text>
                  <Text style={[styles.cardMetaValue, isTablet && styles.cardMetaValueTablet]} numberOfLines={1}>
                    {cardholder ? cardholder.toUpperCase() : 'CIKKA MEMBER'}
                  </Text>
                </View>

                <View style={styles.cardMetaBlockCenter}>
                  <Text style={[styles.cardMetaLabel, isTablet && styles.cardMetaLabelTablet]}>EXPIRES</Text>
                  <Text style={[styles.cardMetaValue, isTablet && styles.cardMetaValueTablet]}>{expiry || '12/28'}</Text>
                </View>

                {/* Network Badge */}
                <View style={styles.cardNetworkWrap}>
                  {selectedBank.network === 'MASTERCARD' ? (
                    <Svg width={isTablet ? 42 : 28} height={isTablet ? 26 : 18} viewBox="0 0 32 20">
                      <Circle cx="10" cy="10" r="10" fill="#EB001B" />
                      <Circle cx="22" cy="10" r="10" fill="#F79E1B" fillOpacity={0.88} />
                    </Svg>
                  ) : (
                    <Text style={[styles.cardNetworkText, isTablet && styles.cardNetworkTextTablet]}>
                      {selectedBank.network}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Form Fields Stack matching AddCardScreen Structure */}
          <Animated.View
            style={[
              styles.formStack,
              isTablet && styles.formStackTablet,
              { opacity: entranceAnim, transform: [{ translateY: formTranslateY }] },
            ]}
          >
            {/* 1. Bank Issuer Selector Button */}
            <View style={styles.inputGroup}>
              <Text style={[styles.fieldLabel, isTablet && styles.fieldLabelTablet]}>SELECT BANK ISSUER</Text>
              <TouchableOpacity
                style={[styles.bankPickerBtn, isTablet && styles.bankPickerBtnTablet]}
                onPress={() => setShowBankPicker(true)}
                activeOpacity={0.85}
              >
                <View style={styles.bankPickerLeft}>
                  <View style={[styles.bankPickerLogoBox, isTablet && styles.bankPickerLogoBoxTablet]}>
                    {selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id] ? (
                      <Image
                        source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                        style={[styles.bankPickerLogoImg, isTablet && styles.bankPickerLogoImgTablet]}
                        resizeMode="contain"
                      />
                    ) : (
                      selectedBank.logoComponent || <CreditCard size={isTablet ? 22 : 18} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={[styles.bankPickerName, isTablet && styles.bankPickerNameTablet]} numberOfLines={1}>
                    {selectedBank.name}
                  </Text>
                </View>
                <View style={styles.bankPickerRight}>
                  <Text style={[styles.changeText, isTablet && styles.changeTextTablet]}>Change</Text>
                  <ChevronRight size={isTablet ? 18 : 14} color="#8B5CF6" strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
            </View>

            {/* 2. Last 4 Digits of Card */}
            <View style={styles.inputGroup}>
              <Text style={[styles.fieldLabel, isTablet && styles.fieldLabelTablet]}>LAST 4 DIGITS OF CARD</Text>
              <TouchableOpacity
                activeOpacity={1}
                onPress={() => last4InputRef.current?.focus()}
                style={[
                  styles.maskedInputBox,
                  isTablet && styles.maskedInputBoxTablet,
                  focusedField === 'last4' && styles.inputFocused,
                ]}
              >
                <Text style={[styles.dotsMask, isTablet && styles.dotsMaskTablet]} pointerEvents="none">
                  •••• •••• ••••
                </Text>
                <TextInput
                  ref={last4InputRef}
                  style={[styles.last4TextInput, isTablet && styles.last4TextInputTablet]}
                  value={last4}
                  onChangeText={handleLast4Change}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="4820"
                  placeholderTextColor="#52525B"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  onFocus={() => handleFieldFocus('last4')}
                  onBlur={() => setFocusedField(null)}
                />
              </TouchableOpacity>
            </View>

            {/* 3. Primary Action Button */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                isTablet && (isCompactTabletHeight ? styles.submitBtnTabletCompact : styles.submitBtnTablet),
                (isSubmitting || isFetchingBill) && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={isSubmitting || isFetchingBill}
              activeOpacity={0.88}
            >
              {(isSubmitting || isFetchingBill) ? (
                <ActivityIndicator size="small" color="#000000" style={{ marginRight: 8 }} />
              ) : null}
              <Text
                style={[
                  styles.submitBtnText,
                  isTablet && (isCompactTabletHeight ? styles.submitBtnTextTabletCompact : styles.submitBtnTextTablet),
                  (isSubmitting || isFetchingBill) && styles.submitBtnTextDisabled,
                ]}
              >
                {(isSubmitting || isFetchingBill) ? 'Verifying with Bharat Connect...' : 'Verify & Link Card'}
              </Text>
              {!(isSubmitting || isFetchingBill) && (
                <ArrowRight
                  size={isTablet ? (isCompactTabletHeight ? 20 : 22) : 18}
                  color="#000000"
                  strokeWidth={2.5}
                />
              )}
            </TouchableOpacity>

            {/* Safeguard Notice */}
            <View style={styles.safeguardRow}>
              <ShieldCheck size={isTablet ? 18 : 14} color="#71717A" strokeWidth={2} />
              <Text style={[styles.safeguardText, isTablet && styles.safeguardTextTablet]}>
                PCI-DSS Bank Grade Security • 256-bit AES
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bank Picker Modal */}
      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank.id}
        onSelectBank={(bank) => {
          setSelectedBank(bank);
          setShowBankPicker(false);
        }}
        onClose={() => setShowBankPicker(false)}
      />

      {/* Duplicate Card Warning Modal */}
      <CardDuplicateModal
        visible={duplicateModalVisible}
        onClose={() => setDuplicateModalVisible(false)}
        bankName={selectedBank?.name}
        bankId={selectedBank?.id}
        last4={last4}
        type={cardModalType}
      />

      {/* Full-Screen Reflecting Animation -> continues onboarding on completion */}
      <ReflectingAnimationModal
        visible={reflectingModalVisible}
        onClose={handleCloseReflectingModal}
        onAnimationComplete={handleReflectingAnimationComplete}
        bank={selectedBank}
        last4={last4}
        expiry={expiry}
        cardholder={cardholder}
      />

      {/* Headless Setu BBPS Bill Fetch Proxy (Completely invisible offscreen, zero UI footprint) */}
      <HeadlessSetuBillFetcher
        sessionUrl={proxySessionUrl}
        targetBankName={selectedBank.name}
        billerId={getBillerForBank(selectedBank.id).billerId}
        mobileNumber={resolvedPhone || phone || (user?.phone || '').replace(/\D/g, '').slice(-10)}
        last4={(last4 || '4820').replace(/\D/g, '').slice(-4)}
        timeoutMs={10000}
        onSuccess={(data) => {
          console.log('[OnboardingCard] Headless Setu bill resolved:', JSON.stringify(data));
          finishCardAddition(data);
        }}
        onError={(err) => {
          console.warn('[OnboardingCard] Headless Setu fetch error:', err);
          handleCardFetchError(err);
        }}
      />
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerWrap: {
    width: '100%',
    marginBottom: 10,
    alignItems: 'center',
  },
  headerWrapCompact: {
    width: '100%',
    marginBottom: 4,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#A1A1AA',
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 320,
  },
  subtitleCompact: {
    opacity: 0.78,
  },
  cardStage: {
    marginVertical: 8,
    height: CARD_HEIGHT + 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardStageCompact: {
    marginTop: 6,
    marginBottom: 4,
    height: Math.round(CARD_HEIGHT * 0.65) + 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCard: {
    borderRadius: 18,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  cardLogoBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLogoImg: {
    width: 26,
    height: 26,
  },
  cardBankName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.2,
    flex: 1,
  },
  cardChipRow: {
    marginTop: 6,
    marginBottom: 6,
  },
  emvChip: {
    width: 38,
    height: 28,
    borderRadius: 5,
    padding: 2,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipInner: {
    width: '100%',
    height: '100%',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 11,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 11,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipCenterCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  cardNumberRow: {
    marginVertical: 4,
  },
  cardNumberText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cardMetaBlock: {
    flex: 1.6,
  },
  cardMetaBlockCenter: {
    flex: 0.9,
  },
  cardMetaLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 7.5,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cardMetaValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.8,
  },
  cardNetworkWrap: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  cardNetworkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter_800ExtraBold',
    fontStyle: 'italic',
    letterSpacing: 0.8,
  },

  /* Form Fields Stack */
  formStack: {
    width: '100%',
    gap: 12,
    marginTop: 4,
  },
  inputGroup: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#71717A',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
    paddingLeft: 2,
  },

  /* Bank Picker Button */
  bankPickerBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  bankPickerLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankPickerLogoImg: {
    width: 28,
    height: 28,
  },
  bankPickerName: {
    fontSize: 14.5,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  bankPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  changeText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#8B5CF6',
  },

  /* Masked Last 4 Input */
  maskedInputBox: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dotsMask: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
    color: '#52525B',
    letterSpacing: 2,
  },
  last4TextInput: {
    flex: 1,
    height: '100%',
    fontSize: 15.5,
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
    includeFontPadding: false,
  },

  /* Grid Row */
  rowGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  standardInput: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    fontSize: 14.5,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  cvvInput: {
    letterSpacing: 4,
    fontSize: 16,
  },
  inputFocused: {
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: '#141419',
    shadowOpacity: 0,
    elevation: 0,
  },

  /* Submit CTA Button */
  submitBtn: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  submitBtnDisabled: {
    backgroundColor: '#16161B',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    color: '#000000',
    letterSpacing: 0.2,
  },
  submitBtnTextDisabled: {
    color: '#52525B',
  },

  /* Safeguard row */
  safeguardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    paddingBottom: 16,
  },
  safeguardText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#71717A',
  },
  // Tablet / iPad / Laptop responsive overrides (mobile styles above unchanged)
  scrollContentTablet: {
    paddingHorizontal: 36,
  },
  headerWrapTablet: {
    marginBottom: 20,
    maxWidth: 720,
  },
  titleTablet: {
    fontSize: 38,
    letterSpacing: -0.7,
    marginBottom: 10,
  },
  titleTabletCompact: {
    fontSize: 32,
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitleTablet: {
    fontSize: 18,
    lineHeight: 26,
    maxWidth: 700,
  },
  subtitleTabletCompact: {
    fontSize: 16.5,
    lineHeight: 24,
    maxWidth: 660,
  },
  liveCardTablet: {
    borderRadius: 26,
    padding: 28,
  },
  cardLogoBoxTablet: {
    width: 42,
    height: 42,
  },
  cardLogoImgTablet: {
    width: 38,
    height: 38,
  },
  cardBankNameTablet: {
    fontSize: 20,
  },
  emvChipTablet: {
    width: 56,
    height: 40,
    borderRadius: 7,
  },
  cardNumberTextTablet: {
    fontSize: 25,
    letterSpacing: 4,
  },
  cardMetaLabelTablet: {
    fontSize: 11,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  cardMetaValueTablet: {
    fontSize: 16,
  },
  cardNetworkTextTablet: {
    fontSize: 18,
  },
  formStackTablet: {
    maxWidth: 560,
    alignSelf: 'center',
    gap: 18,
    marginTop: 12,
  },
  fieldLabelTablet: {
    fontSize: 12.5,
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  bankPickerBtnTablet: {
    height: 62,
    paddingHorizontal: 18,
    borderRadius: 18,
  },
  bankPickerLogoBoxTablet: {
    width: 38,
    height: 38,
    borderRadius: 10,
  },
  bankPickerLogoImgTablet: {
    width: 32,
    height: 32,
  },
  bankPickerNameTablet: {
    fontSize: 17,
  },
  changeTextTablet: {
    fontSize: 16,
  },
  maskedInputBoxTablet: {
    height: 62,
    paddingHorizontal: 18,
    borderRadius: 18,
    gap: 12,
  },
  dotsMaskTablet: {
    fontSize: 17,
  },
  last4TextInputTablet: {
    fontSize: 18,
  },
  submitBtnTablet: {
    maxWidth: 480,
    alignSelf: 'center',
    height: 66,
    borderRadius: 22,
    gap: 10,
    marginTop: 12,
  },
  submitBtnTabletCompact: {
    maxWidth: 480,
    alignSelf: 'center',
    height: 60,
    borderRadius: 20,
    gap: 10,
    marginTop: 10,
  },
  submitBtnTextTablet: {
    fontSize: 19,
  },
  submitBtnTextTabletCompact: {
    fontSize: 17,
  },
  safeguardTextTablet: {
    fontSize: 14.5,
  },
});
