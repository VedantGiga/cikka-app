import { createBillpaySession } from '@/api/billpay';
import { BANK_IMAGE_MAP, BankItem, BankPickerModal, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { CardDuplicateModal } from '@/components/pay/CardDuplicateModal';
import { HeadlessSetuBillFetcher, type FetchedBillData } from '@/components/pay/HeadlessSetuBillFetcher';
import { getBillerForBank, getCardBillParams } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { isDuplicateCard, useCards } from '@/context/CardContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import '@/utils/applyGlobalFont';
import { AUTH_STORAGE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Path, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';

const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface AddCardScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function AddCardScreen({ onNavigate, onBack }: AddCardScreenProps) {
  const insets = useSafeAreaInsets();
  const { appWidth, appHeight } = useResponsiveLayout();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20);

  const cardWidth = Math.min(296, appWidth - 44);
  const cardHeight = Math.round(cardWidth / 1.586);
  const defaultAddCardBlackHeight = Math.round(appHeight * 0.35);
  const dragDistance = Math.round(appHeight * 0.15); // ~120px travel distance between 65% and 80% sheet

  const { cards, addCard } = useCards();
  const { user } = useAuth();

  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
  const [cardModalType, setCardModalType] = useState<'duplicate' | 'not_found'>('duplicate');

  const [last4, setLast4] = useState('4820');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('');
  const [cardholder, setCardholder] = useState(
    user?.name && !user.name.toLowerCase().includes('sujal')
      ? user.name.toUpperCase()
      : 'CIKKA MEMBER'
  );

  // Headless Setu BBPS Proxy State
  const [isFetchingBill, setIsFetchingBill] = useState(false);
  const [proxySessionUrl, setProxySessionUrl] = useState<string | null>(null);
  const [resolvedPhone, setResolvedPhone] = useState<string>(() => {
    return (user?.phone || '').replace(/\D/g, '').slice(-10);
  });
  const hasCompletedLinkingRef = useRef(false);
  const safetyTimerRef = useRef<any>(null);

  useEffect(() => {
    let p = (user?.phone || '').replace(/\D/g, '').slice(-10);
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
  }, [user?.phone]);

  // Animation drivers
  const cardFloatAnim = useRef(new Animated.Value(0)).current;
  const cardSheenAnim = useRef(new Animated.Value(0)).current;

  // Sheet Expansion Animation matching Screens.html (0 = 65% height, 1 = 80% height)
  const [isSheetExpanded, setIsSheetExpanded] = useState(false);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetExpandAnim = useRef(new Animated.Value(0)).current;
  const isSheetExpandedRef = useRef(false);
  const panStartAnimVal = useRef(0);
  const sheetScrollRef = useRef<ScrollView>(null);

  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const animateSheetExpansion = (expanded: boolean) => {
    isSheetExpandedRef.current = expanded;
    setIsSheetExpanded(expanded);
    Animated.spring(sheetExpandAnim, {
      toValue: expanded ? 1 : 0,
      damping: 24,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  };

  // PanResponder to allow buttery smooth dragging of white sheet up to 80% or down to 65%
  const dragPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dy) > 2,
      onMoveShouldSetPanResponderCapture: (_, gestureState) => Math.abs(gestureState.dy) > 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        setIsDraggingSheet(true);
        sheetExpandAnim.stopAnimation((val) => {
          panStartAnimVal.current = val;
        });
      },
      onPanResponderMove: (_, gestureState) => {
        const deltaProgress = -gestureState.dy / dragDistance;
        const nextVal = Math.min(1, Math.max(0, panStartAnimVal.current + deltaProgress));
        sheetExpandAnim.setValue(nextVal);
      },
      onPanResponderRelease: (_, gestureState) => {
        setIsDraggingSheet(false);
        if (gestureState.dy < -15 || gestureState.vy < -0.3) {
          animateSheetExpansion(true);
        } else if (gestureState.dy > 15 || gestureState.vy > 0.3) {
          animateSheetExpansion(false);
        } else if (Math.abs(gestureState.dy) <= 6) {
          animateSheetExpansion(!isSheetExpandedRef.current);
        } else {
          sheetExpandAnim.stopAnimation((currentVal) => {
            animateSheetExpansion(currentVal >= 0.5);
          });
        }
      },
      onPanResponderTerminate: () => {
        setIsDraggingSheet(false);
        sheetExpandAnim.stopAnimation((currentVal) => {
          animateSheetExpansion(currentVal >= 0.5);
        });
      },
    })
  ).current;

  // Keyboard listeners
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      animateSheetExpansion(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleInputFocus = (offsetY: number) => {
    animateSheetExpansion(true);
    setTimeout(() => {
      sheetScrollRef.current?.scrollTo({ y: offsetY, animated: true });
    }, 60);
  };

  // Card continuous float and metallic sheen sweep
  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cardFloatAnim, {
          toValue: 1,
          duration: 2700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cardFloatAnim, {
          toValue: 0,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    const sheenLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(cardSheenAnim, {
          toValue: 1,
          duration: 1800,
          easing: CUBIC_BEZIER,
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    );
    sheenLoop.start();

    return () => {
      floatLoop.stop();
      sheenLoop.stop();
    };
  }, [cardFloatAnim, cardSheenAnim]);

  // Pull transforms
  const sheetPullTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -dragDistance],
  });

  const cardFloatY = cardFloatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  const cardTilt = cardFloatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '0.6deg'],
  });

  const cardExpandScale = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.72],
  });

  const cardExpandTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });

  const cardExpandOpacity = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.88],
  });

  const stageTitleScale = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });

  const stageTitleTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  const sheenTranslateX = cardSheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-cardWidth, cardWidth * 1.5],
  });

  const sheenOpacity = cardSheenAnim.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 0.16, 0.12, 0],
  });

  const finishCardAddition = async (billData?: FetchedBillData) => {
    if (hasCompletedLinkingRef.current) return;
    hasCompletedLinkingRef.current = true;

    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    setProxySessionUrl(null);
    setIsFetchingBill(false);

    try {
      Vibration.vibrate([25, 30, 25]);
    } catch (e) { }

    let formattedDue = '₹0.00';
    let formattedMinDue = '₹0.00';
    let parsedDueDate = new Date();
    parsedDueDate.setDate(parsedDueDate.getDate() + 25);
    let dueText = 'in 25 days';

    const parseIndianBankDate = (dateStr: string): Date | null => {
      if (!dateStr) return null;
      const trimmed = dateStr.trim();
      let parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) return parsed;
      const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const month = parseInt(dmyMatch[2], 10) - 1;
        const year = parseInt(dmyMatch[3], 10);
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) return d;
      }
      const dMonYMatch = trimmed.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,9})[\s\-]+(\d{4})$/);
      if (dMonYMatch) {
        const day = parseInt(dMonYMatch[1], 10);
        const monthStr = dMonYMatch[2].slice(0, 3).toLowerCase();
        const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        const monthIdx = months.indexOf(monthStr);
        const year = parseInt(dMonYMatch[3], 10);
        if (monthIdx !== -1) {
          const d = new Date(year, monthIdx, day);
          if (!isNaN(d.getTime())) return d;
        }
      }
      return null;
    };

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

    try {
      await addCard({
        name: selectedBank.name,
        bankName: selectedBank.name,
        last4: (last4 || '4820').replace(/\D/g, '').slice(-4),
        expiry: expiry || '12/28',
        cardholder: (billData?.customerName || cardholder || 'CIKKA MEMBER').toUpperCase(),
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
      });
    } catch (e: any) {
      if (e?.code === 'CARD_ALREADY_EXISTS') {
        setIsFetchingBill(false);
        setCardModalType('duplicate');
        setDuplicateModalVisible(true);
        return;
      }
      console.warn('Card submission error:', e);
    }

    if (onNavigate) {
      onNavigate('pay');
    } else if (onBack) {
      onBack();
    }
  };

  const handleLinkCardSubmit = async () => {
    Keyboard.dismiss();
    if (isFetchingBill || hasCompletedLinkingRef.current) return;
    setIsFetchingBill(true);
    hasCompletedLinkingRef.current = false;

    const bankMeta = getBillerForBank(selectedBank.id);
    const cleanLast4 = (last4 || '4820').replace(/\D/g, '').slice(-4);
    if (isDuplicateCard(cards, selectedBank.name, cleanLast4, selectedBank.id)) {
      setIsFetchingBill(false);
      setCardModalType('duplicate');
      setDuplicateModalVisible(true);
      return;
    }

    let phoneToUse = (resolvedPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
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

    console.log(`[AddCard] Starting headless Setu proxy fetch for ${selectedBank.name} (${bankMeta.billerId}), phone: ${phoneToUse ? '***' + phoneToUse.slice(-4) : 'none'}, last4: ${cleanLast4}`);

    try {
      const billParams = getCardBillParams(bankMeta.billerId, phoneToUse, cleanLast4);
      let session: { link: string; sessionId: string } | null = null;

      try {
        session = await createBillpaySession({
          categoryName: 'Credit Card',
          billerId: bankMeta.billerId,
          billParams,
        });
      } catch (firstErr: any) {
        console.warn('[AddCard] Specific biller session failed, retrying category session:', firstErr?.message);
        try {
          session = await createBillpaySession({ categoryName: 'Credit Card' });
        } catch (secondErr: any) {
          console.warn('[AddCard] Category session failed, trying generic session:', secondErr?.message);
          try {
            session = await createBillpaySession({});
          } catch (thirdErr: any) {
            console.warn('[AddCard] All BBPS session endpoints unavailable:', thirdErr?.message);
          }
        }
      }

      if (session?.link) {
        console.log('[AddCard] Proxy session active, mounting headless Setu WebView:', session.link);
        setProxySessionUrl(session.link);

        // Safety fallback timer: give Setu up to 10s to verify and fetch
        if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = setTimeout(() => {
          if (!hasCompletedLinkingRef.current) {
            console.warn('[AddCard] Proxy session timeout after 10s - card could not be verified');
            handleCardFetchError('TIMEOUT');
          }
        }, 10000);
      } else {
        handleCardFetchError('NO_SESSION');
      }
    } catch (err) {
      console.warn('[AddCard] Error in card linking flow:', err);
      handleCardFetchError('FLOW_ERROR');
    }
  };

  const handleCardFetchError = (reason?: string) => {
    console.warn('[AddCard] Card fetch failed / card does not exist:', reason);
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    hasCompletedLinkingRef.current = false;
    setIsFetchingBill(false);
    setProxySessionUrl(null);
    setCardModalType('not_found');
    setDuplicateModalVisible(true);
  };

  return (
    <View style={styles.rootContainer}>
      {/* ── 1. UPPER BLACK SECTION WITH VIOLET GRADIENT & RADIAL GLOW ── */}
      <View style={[styles.blackSection, { height: defaultAddCardBlackHeight }]}>
        {/* Exact luxury black-to-violet gradient matching reference image and Screens.html (#home-black-section) */}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: '#09090B',
              ...(Platform.OS === 'web'
                ? {
                  backgroundImage:
                    'radial-gradient(ellipse 80% 58% at 50% 20%, rgba(139, 92, 246, 0.16) 0%, rgba(124, 58, 237, 0.09) 32%, rgba(91, 33, 182, 0.03) 62%, rgba(9, 9, 11, 0.98) 88%), linear-gradient(180deg, #181028 0%, #140E22 32%, #09090B 85%)',
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '100% 100%',
                }
                : {}),
            } as any,
          ]}
          pointerEvents="none"
        >
          {/* Linear vertical depth gradient */}
          <LinearGradient
            colors={['#181028', '#140E22', '#0D0916', '#09090B']}
            locations={[0, 0.32, 0.68, 1.0]}
            style={StyleSheet.absoluteFill}
          />
          {/* Centered atmospheric radial violet glow matching reference image (#211637 peak at cy=20%) */}
          {Platform.OS !== 'web' && (
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Defs>
                <RadialGradient
                  id="homeAmbientVioletGlowAddCard"
                  cx="50%"
                  cy="20%"
                  rx="80%"
                  ry="58%"
                  r="75%"
                  fx="50%"
                  fy="20%"
                >
                  <Stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.16} />
                  <Stop offset="32%" stopColor="#7C3AED" stopOpacity={0.09} />
                  <Stop offset="62%" stopColor="#5B21B6" stopOpacity={0.03} />
                  <Stop offset="88%" stopColor="#09090B" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#homeAmbientVioletGlowAddCard)" />
            </Svg>
          )}
        </View>

        {/* Top Bar: Clean Centered Title matching Screens.html (#add-card-stage-title) */}
        <View style={[styles.stageViewAddCard, { paddingTop: topPadding + 4 }]}>
          <Animated.View
            style={[
              styles.addCardTopBar,
              {
                transform: [
                  { scale: stageTitleScale },
                  { translateY: stageTitleTranslateY },
                ],
              },
            ]}
          >
            <Text style={styles.addCardStageTitle}>Link Credit Card</Text>
          </Animated.View>

          {/* Centered Live ID-1 Credit Card (1.586 : 1 Ratio) matching #live-card-preview-container */}
          <View style={styles.addCardLiveCardWrap}>
            <Animated.View
              style={{
                opacity: cardExpandOpacity,
                transform: [
                  { scale: cardExpandScale },
                  { translateY: cardExpandTranslateY },
                ],
              }}
            >
              <Animated.View
                style={[
                  styles.liveCardPreview,
                  {
                    width: cardWidth,
                    height: cardHeight,
                    transform: [
                      { translateY: cardFloatY },
                      { rotateZ: cardTilt },
                    ],
                  },
                ]}
              >
                {/* Brushed Titanium Surface */}
                <LinearGradient
                  colors={
                    selectedBank?.id === 'federal' || /federal/i.test(selectedBank?.name || '')
                      ? ['#0d9488', '#083344', '#042f2e']
                      : ['#1c1c24', '#0f0f14', '#181820']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />

                {/* Metallic Sheen Sweep (Straight specular reflection) */}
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

                {/* Card Row 1: Dynamic Bank Logo & Contactless Wave */}
                <View style={styles.cardRow1}>
                  <View style={styles.cardBankWrap}>
                    <View style={styles.cardLogoBox}>
                      <Image
                        source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                        style={styles.cardBankLogoImg}
                        contentFit="contain"
                      />
                    </View>
                    <Text style={styles.cardBankName} numberOfLines={1}>
                      {selectedBank.name}
                    </Text>
                  </View>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={2}>
                    <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                    <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                    <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                  </Svg>
                </View>

                {/* Card Row 2: Authentic EMV Brass Smart Chip */}
                <View style={styles.cardChipRow}>
                  <LinearGradient
                    colors={['#f5dfa3', '#d4af37', '#9c7810']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.emvChip}
                  >
                    <View style={styles.chipInner}>
                      <View style={styles.chipLineH} />
                      <View style={styles.chipLineV1} />
                      <View style={styles.chipLineV2} />
                      <View style={styles.chipCenterCircle} />
                    </View>
                  </LinearGradient>
                </View>

                {/* Card Row 3: Embossed Monospace Card Number */}
                <View style={styles.cardNumberRow}>
                  <Text style={styles.cardNumberText}>
                    •••• •••• •••• {last4 ? last4.padEnd(4, '•').slice(0, 4) : '4820'}
                  </Text>
                </View>

                {/* Card Row 4: Cardholder, Expiry & Network Brand Badge */}
                <View style={styles.cardRow4}>
                  <View>
                    <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                    <Text style={styles.cardMetaValue}>{cardholder || 'CIKKA MEMBER'}</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.cardMetaLabel}>EXPIRES</Text>
                    <Text style={styles.cardMetaValue}>{expiry || '12/28'}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.cardNetworkText}>{selectedBank.network.toUpperCase()}</Text>
                  </View>
                </View>
              </Animated.View>
            </Animated.View>
          </View>
        </View>
      </View>

      {/* ── 2. LOWER WHITE SHEET (EXPLORE SECTION / ADD CARD FORM) ── */}
      <Animated.View
        style={[
          styles.whiteSheet,
          {
            transform: [
              {
                translateY: sheetPullTranslateY,
              },
            ],
          },
        ]}
      >
        <ScrollView
          ref={sheetScrollRef}
          style={styles.sheetScroll}
          contentContainerStyle={[
            styles.sheetScrollContent,
            { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 180 },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!isDraggingSheet}
          bounces={true}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.addCardTabContainer}>
            {/* Pull handle indicator matching Screens.html (.sheet-pull-handle) */}
            <View
              style={styles.sheetPullPillWrap}
              {...dragPanResponder.panHandlers}
            >
              <View style={styles.sheetPullPill} />
            </View>

            {/* Header: Card Credentials + Close 'X' button */}
            <View style={styles.addCardHeaderBar}>
              <View style={{ flex: 1 }} {...dragPanResponder.panHandlers}>
                <Text style={styles.addCardHeaderTitle}>Card Credentials</Text>
                <Text style={styles.addCardHeaderSub}>Drag up to expand or enter details below</Text>
              </View>
              <TouchableOpacity
                onPress={onBack}
                style={styles.addCardCloseBtn}
                activeOpacity={0.75}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* 1. Bank Issuer Selector */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>SELECT BANK ISSUER</Text>
              <TouchableOpacity
                style={styles.bankPickerBtn}
                activeOpacity={0.8}
                onPress={() => setShowBankPicker(true)}
              >
                <View style={styles.bankPickerLeft}>
                  <View style={styles.bankPickerLogoBox}>
                    <Image
                      source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                      style={styles.formBankLogoImg}
                      contentFit="contain"
                    />
                  </View>
                  <Text style={styles.bankPickerName}>{selectedBank.name}</Text>
                </View>
                <View style={styles.bankPickerRight}>
                  <Text style={styles.bankPickerChangeText}>Change</Text>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2}>
                    <Polyline points="6 9 12 15 18 9" />
                  </Svg>
                </View>
              </TouchableOpacity>
            </View>

            {/* 2. Registered Mobile (For BBPS Due Fetch) */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>REGISTERED MOBILE (FOR BBPS DUE FETCH)</Text>
              <View style={styles.phoneInputWrap}>
                <Text style={styles.phonePrefixText}>+91</Text>
                <TextInput
                  style={styles.phoneTextInput}
                  value={resolvedPhone}
                  onChangeText={(val) => setResolvedPhone(val.replace(/\D/g, '').slice(0, 10))}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  placeholderTextColor="#94a3b8"
                  onFocus={() => handleInputFocus(100)}
                />
              </View>
            </View>

            {/* 3. Last 4 Digits of Card */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>LAST 4 DIGITS OF CARD</Text>
              <View style={styles.last4InputWrap}>
                <Text style={styles.maskedDigitsPrefix}>•••• •••• ••••</Text>
                <TextInput
                  style={styles.last4TextInput}
                  value={last4}
                  onChangeText={(val) => setLast4(val.replace(/\D/g, '').slice(0, 4))}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="4820"
                  placeholderTextColor="#94a3b8"
                  onFocus={() => handleInputFocus(120)}
                />
              </View>
            </View>

            {/* 3. Expiry Date & CVV */}
            <View style={styles.formRowGrid}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.formLabel}>EXPIRY DATE</Text>
                <TextInput
                  style={styles.formInput}
                  value={expiry}
                  onChangeText={(val) => {
                    let cleaned = val.replace(/\D/g, '').slice(0, 4);
                    if (cleaned.length >= 3) cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
                    setExpiry(cleaned);
                  }}
                  keyboardType="number-pad"
                  maxLength={5}
                  placeholder="MM/YY"
                  placeholderTextColor="#94a3b8"
                  onFocus={() => handleInputFocus(180)}
                />
              </View>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.formLabel}>CVV</Text>
                <TextInput
                  style={[styles.formInput, { letterSpacing: 4 }]}
                  value={cvv}
                  onChangeText={(v) => setCvv(v.replace(/\D/g, '').slice(0, 4))}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry
                  placeholder="•••"
                  placeholderTextColor="#94a3b8"
                  onFocus={() => handleInputFocus(180)}
                />
              </View>
            </View>

            {/* 4. Cardholder Name */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>CARDHOLDER NAME</Text>
              <TextInput
                style={styles.formInput}
                value={cardholder}
                onChangeText={(v) => setCardholder(v.toUpperCase())}
                placeholder="NAME ON CARD"
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                onFocus={() => handleInputFocus(250)}
              />
            </View>

            {/* 5. CTA Button: Link Card & Fetch Bills */}
            <TouchableOpacity
              style={styles.submitCardBtn}
              onPress={handleLinkCardSubmit}
              activeOpacity={0.88}
              disabled={isFetchingBill}
            >
              {isFetchingBill ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.submitCardBtnText}>Fetching Bill from Bank...</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.submitCardBtnText}>Link Card &amp; Fetch Bills</Text>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Line x1="5" y1="12" x2="19" y2="12" />
                    <Polyline points="12 5 19 12 12 19" />
                  </Svg>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Animated.View>

      {/* Bank Picker Modal */}
      <BankPickerModal
        visible={showBankPicker}
        onClose={() => setShowBankPicker(false)}
        selectedBankId={selectedBank.id}
        onSelectBank={(bank) => {
          setSelectedBank(bank);
          setShowBankPicker(false);
        }}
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

      {/* ── LIVE BILL FETCHING FEEDBACK OVERLAY ── */}
      {isFetchingBill && (
        <View style={styles.fetchingOverlay} pointerEvents="auto">
          <View style={styles.fetchingCard}>
            <View style={styles.fetchingBankLogoWrap}>
              {BANK_IMAGE_MAP[selectedBank.id] ? (
                <Image
                  source={BANK_IMAGE_MAP[selectedBank.id]}
                  style={styles.fetchingBankLogo}
                  contentFit="contain"
                />
              ) : (
                <View style={styles.fetchingBankPlaceholder}>
                  <Text style={styles.fetchingBankPlaceholderText}>{selectedBank.name.slice(0, 2).toUpperCase()}</Text>
                </View>
              )}
            </View>
            <Text style={styles.fetchingTitle}>Fetching {selectedBank.name} Bill</Text>
            <Text style={styles.fetchingSubtitle}>
              Connecting securely to Bharat Connect (BBPS) to fetch your latest due balance...
            </Text>
            <View style={styles.fetchingProgressRow}>
              <ActivityIndicator size="small" color="#c084fc" />
              <Text style={styles.fetchingStatusText}>
                Verifying card ending in {(last4 || '4820').replace(/\D/g, '').slice(-4)}...
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Headless Setu BBPS Bill Fetch Proxy (Completely invisible offscreen, zero UI footprint) */}
      <HeadlessSetuBillFetcher
        sessionUrl={proxySessionUrl}
        targetBankName={selectedBank.name}
        billerId={getBillerForBank(selectedBank.id).billerId}
        mobileNumber={resolvedPhone || (user?.phone || '').replace(/\D/g, '').slice(-10)}
        last4={(last4 || '4820').replace(/\D/g, '').slice(-4)}
        timeoutMs={10000}
        onSuccess={(data) => finishCardAddition(data)}
        onError={(err) => handleCardFetchError(err)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#09090b',
  },
  blackSection: {
    width: '100%',
    backgroundColor: '#09090b',
    position: 'relative',
    overflow: 'hidden',
  },
  stageViewAddCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addCardTopBar: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 6,
    marginBottom: 8,
  },
  addCardStageTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  addCardLiveCardWrap: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCardPreview: {
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.65,
    shadowRadius: 32,
    elevation: 12,
    justifyContent: 'space-between',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 10,
  },
  cardLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 3,
  },
  cardBankLogoImg: {
    width: 26,
    height: 26,
  },
  cardBankName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  cardChipRow: {
    marginVertical: 1,
    zIndex: 10,
  },
  emvChip: {
    width: 34,
    height: 25,
    borderRadius: 5,
    padding: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 4,
    elevation: 2,
  },
  chipInner: {
    flex: 1,
    borderRadius: 3.5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    position: 'relative',
    overflow: 'hidden',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    transform: [{ translateY: -0.5 }],
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '33%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '33%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipCenterCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    transform: [{ translateX: -4.5 }, { translateY: -4.5 }],
  },
  cardNumberRow: {
    marginVertical: 2,
    zIndex: 10,
  },
  cardNumberText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#ffffff',
    letterSpacing: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.85)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 10,
    paddingTop: 1,
  },
  cardMetaLabel: {
    fontSize: 7.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  cardMetaValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  cardNetworkText: {
    fontSize: 13,
    fontWeight: '900',
    fontStyle: 'italic',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 0.5,
  },

  /* Lower White Sheet */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -14 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 16,
    zIndex: 20,
    marginBottom: -160,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 95,
  },
  addCardTabContainer: {
    position: 'relative',
    width: '100%',
    paddingBottom: 24,
  },
  sheetPullPillWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
    paddingBottom: 10,
  },
  sheetPullPill: {
    width: 36,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
  },
  addCardHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  addCardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  addCardHeaderSub: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 1,
  },
  addCardCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formGroup: {
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  bankPickerBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#f2f3f7',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  bankPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  bankPickerLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  formBankLogoImg: {
    width: 26,
    height: 26,
  },
  bankPickerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#09090b',
  },
  bankPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bankPickerChangeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  phoneInputWrap: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  phonePrefixText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14.5,
    color: '#64748b',
    letterSpacing: 0.5,
  },
  phoneTextInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#09090b',
    letterSpacing: 1.5,
    padding: 0,
  },
  last4InputWrap: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  maskedDigitsPrefix: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
    color: '#94a3b8',
    letterSpacing: 2,
  },
  last4TextInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Inter_700Bold',
    fontSize: 15.5,
    color: '#09090b',
    letterSpacing: 2,
    padding: 0,
  },
  formRowGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  formInput: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    paddingHorizontal: 16,
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#09090b',
  },
  submitCardBtn: {
    width: '100%',
    height: 52,
    borderRadius: 18,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  submitCardBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  fetchingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 9, 11, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    zIndex: 9999,
  },
  fetchingCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    backgroundColor: '#13111c',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.22)',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.45,
    shadowRadius: 32,
    elevation: 12,
  },
  fetchingBankLogoWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#1e1a2e',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  fetchingBankLogo: {
    width: 40,
    height: 40,
  },
  fetchingBankPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#272042',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fetchingBankPlaceholderText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#c084fc',
  },
  fetchingTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 6,
  },
  fetchingSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  fetchingProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(192, 132, 252, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.16)',
  },
  fetchingStatusText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    color: '#c084fc',
  },
});
