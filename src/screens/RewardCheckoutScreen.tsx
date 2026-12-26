import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import { useRouter } from 'expo-router';
import { useAppResumeGuard } from '@/utils/useAppResumeGuard';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  TextInput,
  Keyboard,
  Easing,
  PanResponder,
  Platform,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import Reanimated, {
  Extrapolation,
  interpolate,
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { CikkaIcon } from '@/components/CikkaComponents';
import { RazorpayModal, RazorpayCheckoutResult } from '@/components/RazorpayModal';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { useWallet } from '@/context/WalletContext';
import { useAddress } from '@/context/AddressContext';
import { useCards } from '@/context/CardContext';
import { useCart } from '@/context/CartContext';
import { lookupPincode } from '@/services/pincodeLookup';
import { useNotifications } from '@/context/NotificationContext';
import { useRewardCart } from '@/context/RewardCartContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest, isApiError } from '@/api/client';
import {
  describePaymentError,
  PAYMENT_CONFIRMING_MESSAGE,
  RazorpayOrderInfo,
  verifyPaymentWithRetry,
} from '@/services/razorpayCheckout';
import { isDbProductId, resolveVariantId } from '@/services/mallPricing';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  calculatePointsPurchasingPower,
  NORMAL_SELLER_COMMISSION_RATE,
  SPECIAL_SELLER_COMMISSION_RATE,
} from '@/constants/rewards';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { getBankOrBillerLogo } from '@/constants/billerLogos';
import Svg, { Path, Rect, Circle, Line, Polyline } from 'react-native-svg';

import { runTryAsync } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';

export interface AddressItem {
  id?: string;
  name: string;
  fullAddr: string;
  flatNo?: string;
  street?: string;
  landmark?: string;
  pincode: string;
  city: string;
  phone?: string;
  isDefault?: boolean;
}

export interface CardItem {
  id: string;
  razorpayTokenId?: string;
  name: string;
  bankName: string;
  last: string;
  cardNetwork?: string;
  dueText?: string;
}

export interface RewardCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCheckoutScreen({ onNavigate, onBack, data }: RewardCheckoutScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const later = useSafeTimeout();
  const router = useRouter();
  const [redeeming, setRedeeming] = useState(false);
  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const [heroCardWidth, setHeroCardWidth] = useState(SCREEN_WIDTH - 24);
  // Razorpay order for the redemption fee (created by POST /rewards/initiate-redemption)
  const [checkoutOrder, setCheckoutOrder] = useState<RazorpayOrderInfo | null>(null);
  const [checkoutCardLabel, setCheckoutCardLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  // Non-error status line, e.g. "Confirming your payment…" while the redemption is being placed
  const [infoMsg, setInfoMsg] = useState('');

  // ── CI POINTS BALANCE & VALIDATION ──
  // Ledger balance of the signed-in user (GET /rewards/balance); null until known
  const [userCiPoints, setUserCiPoints] = useState<number | null>(null);
  const [loadingPoints, setLoadingPoints] = useState<boolean>(true);
  const [balanceError, setBalanceError] = useState('');
  // Server pricing of this reward after a 409 PRICE_CHANGED (points = round(product price))
  const [serverPoints, setServerPoints] = useState<number | null>(null);
  const [serverValue, setServerValue] = useState<number | null>(null);
  // The reward is gone (404 UNKNOWN_PRODUCT / PRODUCT_UNAVAILABLE)
  const [productUnavailable, setProductUnavailable] = useState(false);

  const [isContactExpanded, setIsContactExpanded] = useState<boolean>(false);

  // ── SAVED TOKENIZED CREDIT CARDS & 3DS FLOW (Synced with Cikka Pay CardContext) ──
  const { cards: walletCards, recordCardPurchase } = useCards();
  const [backendCards, setBackendCards] = useState<CardItem[]>([]);
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(0);

  const cardsList: CardItem[] = React.useMemo(() => {
    return (walletCards || []).map((wc) => {
      const cleanLast4 = (wc.last4 || '').replace(/\D/g, '').slice(-4);
      const cleanBank = (wc.bankName || wc.name || '').toLowerCase().trim();
      const firstToken = cleanBank.split(/\s+/)[0] || '';
      const matchedBackend = backendCards.find((bc) => {
        const bcLast4 = (bc.last || '').replace(/\D/g, '').slice(-4);
        const bcBank = (bc.bankName || bc.name || '').toLowerCase().trim();
        return (
          bcLast4 === cleanLast4 &&
          (bcBank === cleanBank || (firstToken.length >= 3 && bcBank.includes(firstToken)))
        );
      });
      return {
        id: matchedBackend?.id || wc.id,
        razorpayTokenId: matchedBackend?.razorpayTokenId,
        name: wc.bankName || wc.name || 'Card',
        bankName: wc.bankName || wc.name || 'Card',
        last: cleanLast4,
        cardNetwork: (wc.network || matchedBackend?.cardNetwork || 'UNKNOWN').toUpperCase(),
        dueText: 'Credit card',
      };
    });
  }, [walletCards, backendCards]);

  useEffect(() => {
    setSelectedCardIdx((prev) => {
      if (cardsList.length === 0) return -1;
      if (prev >= 0 && prev < cardsList.length) return prev;
      return 0;
    });
  }, [cardsList.length]);
  const [cardSheetVisible, setCardSheetVisible] = useState(false);
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otp, setOtp] = useState(['4', '8', '2', '9', '1', '0']);
  const [resendTimer, setResendTimer] = useState(24);
  const [transactionSession, setTransactionSession] = useState<any>(null);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const cardSheetAnim = useState(() => new Animated.Value(600))[0];
  const otpSheetAnim = useState(() => new Animated.Value(600))[0];

  // Authenticated user profile (profile name & Welcome screen phone)
  const { user } = useAuth();
  const { wallet, isLoading: isWalletLoading, refreshWallet } = useWallet();
  const { refreshNotifications, addNotification } = useNotifications();
  const { cartItem, clearCart } = useRewardCart();
  const { clearCart: clearMallCart } = useCart();
  const panName = user?.name || '';
  const welcomePhone = user?.phone || '';
  const normalizePhoneInput = (raw: string): string => {
    const trimmed = String(raw || '').trim();
    const digits = trimmed.replace(/\D/g, '');
    if ((trimmed.startsWith('+91') || digits.length === 12) && digits.startsWith('91')) {
      return digits.slice(2, 12);
    }
    if (digits.length === 11 && digits.startsWith('0')) {
      return digits.slice(1, 11);
    }
    return digits.slice(0, 10);
  };
  const welcomePhone10 = useMemo(() => normalizePhoneInput(welcomePhone), [welcomePhone]);
  const userEmail = user?.email || 'customer@cikka.club';

  // ── DYNAMIC ADDRESSES STATE (Connected to Profile & Saved Delivery Addresses) ──
  const { addresses: contextAddresses, saveAddress: contextSaveAddress, refreshAddresses } = useAddress();
  const [addressesList, setAddressesList] = useState<AddressItem[]>([]);

  // Refresh saved addresses on screen mount
  useEffect(() => {
    refreshAddresses().catch(() => { });
  }, [refreshAddresses]);

  useEffect(() => {
    if (contextAddresses && contextAddresses.length > 0) {
      const mapped: AddressItem[] = contextAddresses.map((a) => {
        const tag = (a.tag || 'HOME').toUpperCase();
        const tagLabel = a.tagLabel || (tag === 'OFFICE' ? 'Office' : tag === 'OTHER' ? 'Other' : 'Home');
        const prefix = `${tagLabel} · `;
        const displayName = a.name.startsWith(prefix) ? a.name : `${prefix}${a.name || panName || 'User'}`;
        const fullAddr = a.fullAddr || [
          a.flatNo || a.houseNo,
          a.street,
          a.landmark ? `Near ${a.landmark}` : '',
          a.city,
          a.state,
          a.pincode ? `– ${a.pincode}` : '',
        ].filter(Boolean).join(', ');

        return {
          id: a.id,
          name: displayName,
          fullAddr,
          flatNo: a.flatNo || a.houseNo,
          street: a.street,
          landmark: a.landmark,
          pincode: a.pincode || '',
          city: a.city || '',
          phone: a.phone || welcomePhone || '',
          isDefault: a.isDefault,
        };
      });
      setAddressesList(mapped);

      // Default to the default address or preserve selection
      setSelectedAddressIdx((prevIdx) => {
        if (prevIdx >= 0 && prevIdx < mapped.length) return prevIdx;
        const defaultIdx = mapped.findIndex((addr) => addr.isDefault);
        return defaultIdx >= 0 ? defaultIdx : 0;
      });
    }
  }, [contextAddresses, panName, welcomePhone]);

  const [selectedAddressIdx, setSelectedAddressIdx] = useState<number>(0);
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const addressSheetAnim = useState(() => new Animated.Value(600))[0];

  // Keyboard avoidance & synchronized upper hero shrink + auto-scroll
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;
  const isResuming = useAppResumeGuard(keyboardShiftAnim);
  const [currentKeyboardHeight, setCurrentKeyboardHeight] = useState(0);
  const currentKeyboardHeightRef = useRef(0);
  const checkoutScrollRef = useRef<ScrollView>(null);
  const currentScrollYRef = useRef(0);
  const activeFieldKeyRef = useRef<string | null>(null);
  const formFieldRefs = useRef<Record<string, View | null>>({});
  const scrollFocusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addressSheetVisibleRef = useRef(false);
  const otpModalVisibleRef = useRef(false);

  useEffect(() => {
    addressSheetVisibleRef.current = addressSheetVisible;
  }, [addressSheetVisible]);

  useEffect(() => {
    otpModalVisibleRef.current = otpModalVisible;
  }, [otpModalVisible]);

  const heroExpandedHeight = Math.round(SCREEN_HEIGHT * 0.4);
  const heroCompactHeight = 62;
  const keyboardProgressSV = useSharedValue(0);

  const heroAnimatedStyle = useAnimatedStyle(() => ({
    height: interpolate(
      keyboardProgressSV.value,
      [0, 1],
      [heroExpandedHeight, heroCompactHeight],
      Extrapolation.CLAMP
    ),
  }));

  const orbsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(keyboardProgressSV.value, [0, 0.35], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(keyboardProgressSV.value, [0, 1], [0, 16], Extrapolation.CLAMP) },
      { scale: interpolate(keyboardProgressSV.value, [0, 0.45], [1, 0.9], Extrapolation.CLAMP) },
    ],
  }));

  const bottomBarAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(keyboardProgressSV.value, [0, 0.3], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(keyboardProgressSV.value, [0, 0.5], [0, 76], Extrapolation.CLAMP) },
    ],
  }));

  // Slide-to-Pay state & PanResponder
  const SLIDER_THUMB_SIZE = 46;
  const SLIDER_TRACK_PADDING = 5;
  const [sliderTrackWidth, setSliderTrackWidth] = useState(
    Math.max(260, SCREEN_WIDTH - 48)
  );
  const slideX = useRef(new Animated.Value(0)).current;
  const maxDrag = Math.max(0, sliderTrackWidth - (SLIDER_THUMB_SIZE + SLIDER_TRACK_PADDING * 2));
  const maxDragRef = useRef(maxDrag);
  maxDragRef.current = maxDrag;

  const resetSlider = React.useCallback(() => {
    slideX.stopAnimation();
    Animated.spring(slideX, {
      toValue: 0,
      friction: 8,
      tension: 110,
      useNativeDriver: true,
    }).start();
  }, [slideX]);

  const canSlideRef = useRef(false);
  const startRedemptionRef = useRef<() => void>(() => { });

  const slidePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => canSlideRef.current,
        onStartShouldSetPanResponderCapture: () => canSlideRef.current,
        onMoveShouldSetPanResponder: (_, gesture) =>
          canSlideRef.current && (Math.abs(gesture.dx) > 1 || Math.abs(gesture.vx) > 0.05),
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          canSlideRef.current && Math.abs(gesture.dx) > 1,
        onPanResponderGrant: () => {
          slideX.stopAnimation();
        },
        onPanResponderMove: (_, gesture) => {
          const limit = maxDragRef.current;
          if (limit <= 0) return;
          const nextX = Math.max(0, Math.min(limit, gesture.dx));
          slideX.setValue(nextX);
        },
        onPanResponderRelease: (_, gesture) => {
          const limit = maxDragRef.current;
          if (limit <= 0) return;
          if (gesture.dx >= limit * 0.7) {
            Animated.timing(slideX, {
              toValue: limit,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start(() => {
              startRedemptionRef.current();
            });
          } else {
            Animated.spring(slideX, {
              toValue: 0,
              friction: 8,
              tension: 110,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: () => {
          slideX.stopAnimation();
          Animated.spring(slideX, {
            toValue: 0,
            friction: 8,
            tension: 110,
            useNativeDriver: true,
          }).start();
        },
        onShouldBlockNativeResponder: () => true,
      }),
    [slideX]
  );

  const scrollFocusedFieldIntoView = React.useCallback((fieldKey?: string, kbHeightOverride?: number, delayMs = 240) => {
    const key = fieldKey ?? activeFieldKeyRef.current;
    if (!key || addressSheetVisibleRef.current || otpModalVisibleRef.current) return;
    if (scrollFocusTimerRef.current) {
      clearTimeout(scrollFocusTimerRef.current);
    }
    scrollFocusTimerRef.current = setTimeout(() => {
      scrollFocusTimerRef.current = null;
      const kbH = kbHeightOverride ?? currentKeyboardHeightRef.current;
      const targetView = formFieldRefs.current[key];
      if (!targetView?.measureInWindow || kbH <= 0) return;

      targetView.measureInWindow((_x, y, _w, h) => {
        const keyboardTopY = SCREEN_HEIGHT - kbH;
        const maxVisibleBottom = keyboardTopY - 26;
        const minVisibleTop = insets.top + 14 + heroCompactHeight + 24;

        if (y + h > maxVisibleBottom) {
          const delta = y + h - maxVisibleBottom;
          checkoutScrollRef.current?.scrollTo({
            y: Math.max(0, currentScrollYRef.current + delta),
            animated: true,
          });
        } else if (y < minVisibleTop) {
          const delta = minVisibleTop - y;
          checkoutScrollRef.current?.scrollTo({
            y: Math.max(0, currentScrollYRef.current - delta),
            animated: true,
          });
        }
      });
    }, delayMs);
  }, [insets.top]);

  const handleFieldFocus = (fieldKey: string) => {
    activeFieldKeyRef.current = fieldKey;
    if (currentKeyboardHeightRef.current > 0) {
      scrollFocusedFieldIntoView(fieldKey, currentKeyboardHeightRef.current, 120);
    }
  };

  // New address form fields
  const [addrFormName, setAddrFormName] = useState(panName);
  const [addrFormPhone, setAddrFormPhone] = useState(welcomePhone10);
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);
  const lastResolvedPincodeRef = useRef('');
  const [saveToProfile, setSaveToProfile] = useState(true);

  useEffect(() => {
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeLoading(false);
      return;
    }
    if (clean === lastResolvedPincodeRef.current) return;

    const controller = new AbortController();
    let active = true;
    setPincodeLoading(true);
    setPincodeError(null);

    lookupPincode(clean, controller.signal)
      .then((res) => {
        if (!active) return;
        if (res.valid) {
          lastResolvedPincodeRef.current = clean;
          if (res.city) setCity(res.city);
          if (res.state) setAddrState(res.state);
          setPincodeError(null);
        } else {
          setPincodeError(res.message || 'Pincode not found. Please enter a valid 6-digit pincode.');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setPincodeLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [pincode]);

  // Sync profile details when AuthContext finishes loading
  useEffect(() => {
    if (panName) {
      setAddrFormName((prev) => (!prev ? panName : prev));
    }
    if (welcomePhone10) {
      setAddrFormPhone((prev) => (!prev ? welcomePhone10 : prev));
    }
  }, [panName, welcomePhone10]);

  const vpScaleRef = useViewportScaleRef();
  // Keyboard listeners: shrink main hero cleanly & scroll focused field above keyboard (and shift modals)
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const h = e.endCoordinates.height / vpScaleRef.current;
        currentKeyboardHeightRef.current = h;
        setCurrentKeyboardHeight(h);
        const shiftAmount = -Math.max(0, h - (Platform.OS === 'ios' ? 24 : 16));
        keyboardShiftAnim.stopAnimation();
        Animated.timing(keyboardShiftAnim, {
          toValue: shiftAmount,
          duration: Platform.OS === 'ios' ? (e?.duration || 240) : 160,
          useNativeDriver: true,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        }).start();

        if (!addressSheetVisibleRef.current && !otpModalVisibleRef.current) {
          keyboardProgressSV.value = withTiming(1, {
            duration: Platform.OS === 'ios' ? (e?.duration || 220) : 210,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          });
          scrollFocusedFieldIntoView(undefined, h, 240);
        }
      }
    );

    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      (e) => {
        currentKeyboardHeightRef.current = 0;
        activeFieldKeyRef.current = null;
        if (scrollFocusTimerRef.current) {
          clearTimeout(scrollFocusTimerRef.current);
          scrollFocusTimerRef.current = null;
        }
        setCurrentKeyboardHeight(0);
        if (isResuming()) {
          keyboardShiftAnim.stopAnimation();
          keyboardShiftAnim.setValue(0);
        } else Animated.timing(keyboardShiftAnim, {
          toValue: 0,
          duration: Platform.OS === 'ios' ? (e.duration || 240) : 110,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }).start();

        keyboardProgressSV.value = withTiming(0, {
          duration: Platform.OS === 'ios' ? (e?.duration || 220) : 200,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        });
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
      if (scrollFocusTimerRef.current) clearTimeout(scrollFocusTimerRef.current);
    };
  }, [keyboardProgressSV, keyboardShiftAnim, scrollFocusedFieldIntoView]);

  // ── Dynamic User Addresses are driven directly by AddressContext (connected with Profile Saved Addresses) ──

  // ── Fetch the signed-in user's CI Points (GET /rewards/balance, user token; no phone) ──
  const fetchBalance = React.useCallback(async () => {
    return await runTryAsync(async () => {
      setLoadingPoints(true);
      const res = await apiRequest<{ success: boolean; ci_points?: number; source?: string }>('/rewards/balance');
      if (res.success && typeof res.ci_points === 'number') {
        setUserCiPoints(res.ci_points);
        setBalanceError('');
      }
    }, async (err: any) => {
      setUserCiPoints(null);
      setBalanceError(
        isApiError(err) && err.status === 401
          ? 'Please sign in to redeem CI Points.'
          : 'Could not load your CI Points balance. Please try again.'
      );
      console.warn(`[Rewards Balance Fetch Notice] ${err.message}`);
    }, async () => {
      setLoadingPoints(false);
    });
  }, []);

  useEffect(() => {
    fetchBalance();
    refreshWallet().catch(() => { });
  }, [fetchBalance, refreshWallet, user?.id]);

  // ── Fetch Tokenized Saved Cards ──
  useEffect(() => {
    let isMounted = true;
    const fetchSavedCards = async () => {
      try {
        const res = await apiRequest<{ success: boolean; cards?: any[] }>('/cards/saved?scope=mall');
        if (isMounted && res.success && res.cards && res.cards.length > 0) {
          const mapped: CardItem[] = res.cards
            .filter((c: any) => c && c.id && (!c.status || String(c.status).toUpperCase() === 'ACTIVE'))
            .map((c: any) => ({
              id: c.id,
              razorpayTokenId: c.tokenId || c.razorpayTokenId,
              name: `${c.bankName || 'Card'}`,
              bankName: c.bankName || 'Card',
              last: c.last4 || '',
              cardNetwork: (c.cardNetwork || '').toUpperCase(),
              dueText: 'Saved with Razorpay',
            }));
          setBackendCards(mapped);
        }
      } catch (err: any) {
        console.warn(`[Rewards Saved Cards Fetch Notice] ${err.message}`);
      }
    };
    fetchSavedCards();
    return () => {
      isMounted = false;
    };
  }, []);

  // ── OTP Countdown Timer ──
  useEffect(() => {
    if (otpModalVisible && resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((t) => (t > 0 ? t - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [otpModalVisible, resendTimer]);

  const activeAddress: AddressItem | null =
    addressesList.length > 0
      ? addressesList[selectedAddressIdx] || addressesList[0]
      : null;

  const currentPincode = activeAddress?.pincode || '';

  // Contact Information Form Fields (Matching Screenshot 1)
  const [inputEmail, setInputEmail] = useState(userEmail);
  const [inputFirstName, setInputFirstName] = useState('');
  const [inputLastName, setInputLastName] = useState('');
  const [inputPhone, setInputPhone] = useState(welcomePhone);
  const [inputAddress, setInputAddress] = useState('');
  const [inputCity, setInputCity] = useState('');
  const [inputPincode, setInputPincode] = useState('');

  useEffect(() => {
    if (userEmail) {
      setInputEmail((prev) => (!prev || prev === 'customer@cikka.club' ? userEmail : prev));
    }
  }, [userEmail]);

  useEffect(() => {
    if (activeAddress) {
      const cleanName = (activeAddress.name || panName || 'Member').replace(/^(Home|Office|Other)\s*·\s*/i, '').trim();
      const parts = cleanName.split(' ');
      setInputFirstName(parts[0] || '');
      setInputLastName(parts.slice(1).join(' ') || '');
      setInputPhone(activeAddress.phone || welcomePhone || '');
      setInputAddress(activeAddress.fullAddr || '');
      setInputCity(activeAddress.city || '');
      setInputPincode(activeAddress.pincode || '');
    } else {
      if (panName) {
        const parts = panName.trim().split(' ');
        setInputFirstName((prev) => (!prev ? parts[0] || '' : prev));
        setInputLastName((prev) => (!prev ? parts.slice(1).join(' ') || '' : prev));
      }
      if (welcomePhone) {
        setInputPhone((prev) => (!prev ? welcomePhone : prev));
      }
    }
  }, [activeAddress, panName, welcomePhone]);

  const openAddressSheet = () => {
    if (addressesList.length === 0) {
      setShowNewAddressForm(true);
    } else {
      setShowNewAddressForm(false);
    }
    setCurrentKeyboardHeight(0);
    keyboardShiftAnim.setValue(0);
    setAddressSheetVisible(true);
    requestAnimationFrame(() => {
      Animated.timing(addressSheetAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }).start();
    });
  };

  const closeAddressSheet = () => {
    Keyboard.dismiss();
    setCurrentKeyboardHeight(0);
    Animated.timing(addressSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setAddressSheetVisible(false);
      keyboardShiftAnim.setValue(0);
    });
  };

  const handleSaveAddress = async () => {
    if (!flatNo && !street && !pincode) {
      closeAddressSheet();
      return;
    }

    const resolvedName = addrFormName.trim() || panName || 'User';
    const resolvedPhone = normalizePhoneInput(addrFormPhone) || welcomePhone10 || '';
    const cleanPincode = pincode.trim();
    const cleanCity = city.trim();
    const cleanState = addrState.trim();

    const fullAddr = [
      flatNo,
      street,
      landmark ? `Near ${landmark}` : '',
      cleanCity,
      cleanState,
      cleanPincode ? `– ${cleanPincode}` : '',
    ].filter(Boolean).join(', ');

    const newLocalItem: AddressItem = {
      id: `addr_local_${Date.now()}`,
      name: `Home · ${resolvedName}`,
      fullAddr,
      flatNo,
      street,
      landmark,
      pincode: cleanPincode,
      city: cleanCity,
      phone: resolvedPhone,
      isDefault: true,
    };

    setAddressesList((prev) => [newLocalItem, ...prev.filter((a) => a.id !== newLocalItem.id)]);
    setSelectedAddressIdx(0);

    try {
      const saved = await contextSaveAddress({
        name: resolvedName,
        flatNo,
        houseNo: flatNo,
        street,
        landmark,
        pincode: cleanPincode,
        city: cleanCity,
        state: cleanState,
        phone: resolvedPhone,
        tag: 'HOME',
        isDefault: true,
      });
      if (saved) {
        setAddressesList((prev) => [
          {
            id: saved.id,
            name: saved.name.startsWith('Home · ') ? saved.name : `Home · ${saved.name}`,
            fullAddr: saved.fullAddr || fullAddr,
            flatNo: saved.flatNo || saved.houseNo || flatNo,
            street: saved.street || street,
            landmark: saved.landmark || landmark,
            pincode: saved.pincode || cleanPincode,
            city: saved.city || cleanCity,
            phone: saved.phone || resolvedPhone,
            isDefault: true,
          },
          ...prev.filter((a) => a.id !== saved.id && a.id !== newLocalItem.id),
        ]);
        setSelectedAddressIdx(0);
      }
    } catch (err: any) {
      console.warn(`[Address Post Notice]: ${err.message}`);
    }

    setShowNewAddressForm(false);
    setSelectedAddressIdx(0);
    closeAddressSheet();
  };

  const maxModalContentHeight = currentKeyboardHeight > 0
    ? Math.max(280, SCREEN_HEIGHT - currentKeyboardHeight - (Platform.OS === 'ios' ? 80 : 70))
    : Math.min(SCREEN_HEIGHT * 0.85, 720);

  let item = {
    title: 'Sony WH-1000XM5 Wireless Headphones',
    cat: 'PREMIUM ELECTRONICS',
    pts: '1,000 pts',
    ptsNum: 1000,
    icon: 'Headphones',
  };

  let hasCheckoutItem = false;
  let parsedCheckoutItems: any[] = [];
  if (data?.items) {
    if (Array.isArray(data.items)) {
      parsedCheckoutItems = data.items;
    } else if (typeof data.items === 'string') {
      try {
        const parsed = JSON.parse(data.items);
        if (Array.isArray(parsed)) parsedCheckoutItems = parsed;
      } catch (e) {
        // Safe fallback
      }
    }
  }
  if (data?.item) {
    if (typeof data.item === 'object') {
      item = { ...item, ...data.item };
      hasCheckoutItem = true;
    } else if (typeof data.item === 'string') {
      try {
        const parsed = JSON.parse(data.item);
        if (parsed && typeof parsed === 'object') {
          item = { ...item, ...parsed };
          hasCheckoutItem = true;
        }
      } catch (e) {
        // Safe fallback
      }
    }
  } else if (parsedCheckoutItems.length > 0) {
    item = { ...item, ...parsedCheckoutItems[0] };
    hasCheckoutItem = true;
  } else if (cartItem) {
    item = { ...item, ...cartItem };
    hasCheckoutItem = true;
  }

  const checkoutItems: any[] =
    parsedCheckoutItems.length > 0 ? parsedCheckoutItems : [item];
  const isMultiItemCheckout = checkoutItems.length > 1;
  const activeHeroItem = checkoutItems[Math.min(activeHeroIdx, checkoutItems.length - 1)] || item;

  // Only rewards backed by an ACTIVE database product can be redeemed (no demo catalogue ids).
  const rewardProductId = isDbProductId((item as any)?.id) ? String((item as any).id) : null;
  const rewardVariantId = resolveVariantId(
    { variants: (item as any)?.variants },
    (item as any)?.selectedSize,
    (item as any)?.selectedColor
  );
  const allItemsValidDb = checkoutItems.every((ci) => isDbProductId(ci?.id));
  const rewardAvailable = !!rewardProductId && allItemsValidDb && !productUnavailable;

  // Display values; canonical ratio: 6 CI Points = ₹1 with seller commission discount factor.
  const commRate = (item as any)?.isSpecialSeller
    ? SPECIAL_SELLER_COMMISSION_RATE
    : (item as any)?.commissionRate || NORMAL_SELLER_COMMISSION_RATE;
  const rawPtsNum = isMultiItemCheckout
    ? Number(data?.totalPts) ||
    checkoutItems.reduce(
      (sum, ci) => sum + (Number(ci?.ptsNum || String(ci?.pts || '').replace(/[^0-9]/g, '')) || 0),
      0
    )
    : Number(item.ptsNum || String(item.pts || '').replace(/[^0-9]/g, '')) || 0;
  const ptsRequired = serverPoints ?? rawPtsNum;
  const productValue =
    serverValue ??
    (isMultiItemCheckout
      ? checkoutItems.reduce(
        (sum, ci) => sum + (Number(ci?.value) || Number(ci?.price || 0) * Math.max(1, Number(ci?.qty || 1))),
        0
      )
      : Number(data?.mrpValue) ||
      Number((item as any)?.mrpPrice) ||
      Number((item as any)?.price) ||
      (rawPtsNum ? calculatePointsPurchasingPower(rawPtsNum, commRate) : 0));
  const effectiveCiPoints =
    userCiPoints !== null
      ? userCiPoints // /rewards/balance returns MAIN CI points (the spendable balance)
      : balanceError
        ? null
        : !loadingPoints && !isWalletLoading
          ? wallet.mainCiPoints
          : null;
  const walletOnlyPoints = Math.max(0, Number(wallet.ciPoints) || 0);
  const showWithdrawPrompt =
    effectiveCiPoints !== null && effectiveCiPoints < ptsRequired && walletOnlyPoints > 0;
  const hasSufficientPoints =
    effectiveCiPoints !== null && effectiveCiPoints >= ptsRequired;

  // Fee shown before the order exists (server constants: ₹9.99 + 18% GST);
  // the amount charged is the Razorpay order the backend creates.
  const platformFeeTotal = 11.79;
  const grandTotalPayable = platformFeeTotal;

  const openCardSheet = () => {
    Keyboard.dismiss();
    cardSheetAnim.setValue(600);
    setCardSheetVisible(true);
    Animated.spring(cardSheetAnim, {
      toValue: 0,
      damping: 24,
      mass: 0.85,
      stiffness: 200,
      useNativeDriver: true,
    }).start();
  };

  const closeCardSheet = () => {
    Animated.timing(cardSheetAnim, {
      toValue: 600,
      duration: 200,
      useNativeDriver: true,
      easing: Easing.bezier(0.4, 0, 1, 1),
    }).start(() => {
      setCardSheetVisible(false);
      cardSheetAnim.setValue(600);
    });
  };

  const openOtpModal = () => {
    Keyboard.dismiss();
    otpSheetAnim.setValue(600);
    setOtpModalVisible(true);
    Animated.spring(otpSheetAnim, {
      toValue: 0,
      damping: 24,
      mass: 0.85,
      stiffness: 200,
      useNativeDriver: true,
    }).start(() => {
      otpInputs.current[0]?.focus();
    });
    later(() => {
      otpInputs.current[0]?.focus();
    }, 200);
  };

  const closeOtpModal = () => {
    resetSlider();
    Animated.timing(otpSheetAnim, {
      toValue: 600,
      duration: 200,
      useNativeDriver: true,
      easing: Easing.bezier(0.4, 0, 1, 1),
    }).start(() => {
      setOtpModalVisible(false);
      otpSheetAnim.setValue(600);
    });
  };

  const serializedRedemptionItems = React.useMemo(
    () =>
      checkoutItems.map((ci) => {
        const vId = resolveVariantId({ variants: ci?.variants }, ci?.selectedSize, ci?.selectedColor);
        return {
          productId: String(ci.id),
          ...(vId ? { variantId: vId } : {}),
          qty: Math.max(1, Number(ci?.qty || 1)),
          ...(ci?.selectedSize ? { selected_size: ci.selectedSize } : {}),
          ...(ci?.selectedColor ? { selected_color: ci.selectedColor } : {}),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parsedCheckoutItems.length, rewardProductId, rewardVariantId]
  );

  /** Shipping + reward fields shared by pay-with-card and initiate-redemption. */
  const buildRedemptionBody = () => {
    const combinedName = `${inputFirstName} ${inputLastName}`.trim();
    return {
      productId: rewardProductId,
      ...(rewardVariantId ? { variantId: rewardVariantId } : {}),
      ...((item as any)?.selectedSize ? { selected_size: (item as any).selectedSize } : {}),
      ...((item as any)?.selectedColor ? { selected_color: (item as any).selectedColor } : {}),
      // Always the whole C-Cart (with quantities); the server prices every line.
      items: serializedRedemptionItems,
      ...(activeAddress?.id ? { addressId: activeAddress.id } : {}),
      // Sent so the server can tell us when the price moved (409 PRICE_CHANGED)
      pointsRequired: ptsRequired,
      delivery_option: 'standard',
      customer_name: combinedName || activeAddress?.name || panName || 'Customer',
      customer_phone: inputPhone.trim() || activeAddress?.phone || welcomePhone || '',
      customer_email: inputEmail.trim() || userEmail,
      delivery_address: inputAddress.trim() || activeAddress?.fullAddr || '',
      pincode: inputPincode.trim() || currentPincode || '',
      city: inputCity.trim() || activeAddress?.city || '',
      state: (activeAddress as any)?.state || '',
    };
  };

  /** Redemption errors (409 price moved, 400 INSUFFICIENT_POINTS, 404 product gone, 401). */
  const handleRedemptionError = (err: unknown) => {
    if (isApiError(err)) {
      if (err.status === 409 && err.code === 'PRICE_CHANGED') {
        const pts = Number(err.body?.required_ci_points);
        const value = Number(err.body?.product_value);
        if (Number.isFinite(pts) && pts > 0) setServerPoints(pts);
        if (Number.isFinite(value) && value > 0) setServerValue(value);
        setErrorMsg(
          Number.isFinite(pts) && pts > 0
            ? `This reward now needs ${pts.toLocaleString('en-IN')} CI Points. Please review and confirm again.`
            : 'The price of this reward has changed. Please review and confirm again.'
        );
        return;
      }
      if (err.code === 'INSUFFICIENT_POINTS') {
        if (typeof err.body?.current_ci_points === 'number') setUserCiPoints(err.body.current_ci_points);
        if (typeof err.body?.required_ci_points === 'number') setServerPoints(err.body.required_ci_points);
        setErrorMsg(describePaymentError(err));
        return;
      }
      if (err.status === 404 || err.code === 'UNKNOWN_PRODUCT' || err.code === 'PRODUCT_UNAVAILABLE') {
        setProductUnavailable(true);
        setErrorMsg('This reward is no longer available. Please choose another one.');
        return;
      }
      if (err.status === 401) {
        setErrorMsg('Please sign in to redeem CI Points.');
        return;
      }
    }
    setErrorMsg(describePaymentError(err, 'Could not start the redemption. Please try again.'));
  };

  /** POST /rewards/initiate-redemption → Razorpay order for the fee, opened in Checkout. */
  const openFeeCheckout = async (cardLabel: string) => {
    const res = await apiRequest<{
      success: boolean;
      order_id: string;
      amount: number;
      amount_in_rupees?: number;
      currency?: string;
      key_id?: string;
      customer_id?: string | null;
      points_required?: number;
      product_value?: number;
    }>('/rewards/initiate-redemption', {
      method: 'POST',
      body: JSON.stringify(buildRedemptionBody()),
    });
    const keyId = res?.key_id || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '';
    if (!res?.success || !res.order_id || !keyId) {
      throw new Error('Could not start the payment. Please try again.');
    }
    if (typeof res.points_required === 'number') setServerPoints(res.points_required);
    if (typeof res.product_value === 'number') setServerValue(res.product_value);
    setCheckoutCardLabel(cardLabel);
    setCheckoutOrder({
      order_id: res.order_id,
      key_id: keyId,
      amount: Number(res.amount),
      currency: res.currency || 'INR',
      customer_id: res.customer_id || null,
    });
  };

  const handleStartRedemption = async () => {
    setErrorMsg('');
    if (!rewardAvailable) {
      setErrorMsg('This reward is not available to redeem right now.');
      resetSlider();
      return;
    }
    if (effectiveCiPoints === null) {
      setErrorMsg(balanceError || 'Checking your CI Points balance…');
      if (!loadingPoints) fetchBalance();
      resetSlider();
      return;
    }
    if (!hasSufficientPoints) {
      setErrorMsg(`You need ${(ptsRequired - effectiveCiPoints).toLocaleString('en-IN')} more CI Points to redeem this reward.`);
      resetSlider();
      return;
    }
    const effectiveAddress = inputAddress.trim() || activeAddress?.fullAddr || '';
    if (!effectiveAddress) {
      setErrorMsg('Please enter or select a delivery address to receive your reward.');
      setShowNewAddressForm(true);
      openAddressSheet();
      resetSlider();
      return;
    }

    const selectedCard = cardsList[selectedCardIdx] || cardsList[0];
    setRedeeming(true);
    return await runTryAsync(async () => {
      if (selectedCard) {
        // Saved card: the server re-prices the reward and checks the card is the caller's.
        // Production answers requires_checkout (no order yet): the fee is then paid in Razorpay
        // Checkout via initiate-redemption → confirm-redemption. Stub mode answers requires_otp.
        const res = await apiRequest<{
          success: boolean;
          requires_otp?: boolean;
          requires_checkout?: boolean;
          order_id?: string;
          payment_id?: string;
          bank_name?: string;
          card_network?: string;
          card_last4?: string;
          phone_last4?: string;
          amount?: number;
          points_required?: number;
        }>('/rewards/pay-with-card', {
          method: 'POST',
          body: JSON.stringify({
            ...buildRedemptionBody(),
            card_id: selectedCard.id,
            token_id: selectedCard.razorpayTokenId,
            bank_name: selectedCard.bankName,
            card_network: selectedCard.cardNetwork,
            last4: selectedCard.last,
          }),
        });
        if (typeof res.points_required === 'number') setServerPoints(res.points_required);

        if (res.success && res.requires_otp && res.order_id && res.payment_id) {
          setTransactionSession({
            order_id: res.order_id,
            payment_id: res.payment_id,
            bank_name: res.bank_name || selectedCard.bankName || 'Card',
            card_network: res.card_network || selectedCard.cardNetwork || '',
            card_last4: res.card_last4 || selectedCard.last || '',
            phone_last4: res.phone_last4 || (welcomePhone ? welcomePhone.slice(-4) : ''),
            amount: res.amount || grandTotalPayable,
          });
          setOtp(['4', '8', '2', '9', '1', '0']);
          setResendTimer(24);
          openOtpModal();
          return;
        }
        await openFeeCheckout(`${selectedCard.bankName}${selectedCard.last ? ` (•••• ${selectedCard.last})` : ''}`);
        return;
      }
      await openFeeCheckout('Razorpay Checkout');
    }, async (err: any) => {
      handleRedemptionError(err);
      resetSlider();
    }, async () => {
      setRedeeming(false);
    });
  };

  canSlideRef.current = !redeeming && hasSufficientPoints && rewardAvailable && currentKeyboardHeight <= 0;
  startRedemptionRef.current = handleStartRedemption;

  const handleVerifyBankOtp = async (otpOverride?: string) => {
    if (!transactionSession) return;
    const enteredOtp = (typeof otpOverride === 'string' ? otpOverride : otp.join('')).trim();
    if (enteredOtp.length < 4) {
      setErrorMsg('Please enter the complete 6-digit bank security OTP.');
      return;
    }
    setRedeeming(true);
    setErrorMsg('');
    return await runTryAsync(async () => {
      // 202 {processing: true} is retried; duplicate: true means the redemption already exists.
      const res = await verifyPaymentWithRetry<{
        success: boolean;
        verified: boolean;
        order_id?: string;
        redemption_id?: string;
        customer_payment_id?: string;
        courier?: string;
        message?: string;
      }>(
        '/rewards/verify-card-otp',
        {
          order_id: transactionSession.order_id,
          payment_id: transactionSession.payment_id,
          otp: enteredOtp,
          productId: rewardProductId,
          ...(rewardVariantId ? { variantId: rewardVariantId } : {}),
          ...(isMultiItemCheckout ? { items: serializedRedemptionItems } : {}),
          product_name: isMultiItemCheckout
            ? `${item.title} +${checkoutItems.length - 1} more`
            : item.title,
          product_value: productValue,
          points_burned: ptsRequired,
          customer_name: `${inputFirstName} ${inputLastName}`.trim() || activeAddress?.name || panName || 'Customer',
          customer_email: inputEmail.trim() || userEmail,
          customer_phone: inputPhone.trim() || activeAddress?.phone || welcomePhone || '',
          delivery_address: inputAddress.trim() || activeAddress?.fullAddr || '',
          pincode: inputPincode.trim() || currentPincode || '',
          city: inputCity.trim() || activeAddress?.city || '',
          pickup_pincode: '122008',
          carrier_name: 'Standard Delivery',
          delivery_option: 'standard',
        },
        { onProcessing: () => setInfoMsg(PAYMENT_CONFIRMING_MESSAGE) }
      );

      if (res.success && res.verified) {
        setInfoMsg('');
        closeOtpModal();
        refreshWallet();
        refreshNotifications?.().catch(() => { });
        const usedCard = cardsList[selectedCardIdx];
        if (usedCard) {
          void recordCardPurchase(
            {
              id: usedCard.id,
              bankName: transactionSession.bank_name || usedCard.bankName,
              last4: transactionSession.card_last4 || usedCard.last,
            },
            grandTotalPayable
          );
        }
        const rewardOrderNum = res.order_id || transactionSession.order_id;
        const rewardImg = (item as any)?.image || (Array.isArray((item as any)?.images) ? (item as any).images[0] : '') || '';
        const rewardTitle = isMultiItemCheckout
          ? `${item?.title || 'Rewards Store Item'} +${checkoutItems.length - 1} more`
          : item?.title || 'Rewards Store Item';
        addNotification({
          category: 'orders',
          type: 'ORDER_PLACED',
          title: rewardTitle,
          desc: `Reward order placed · ${ptsRequired.toLocaleString('en-IN')} CI Pts • ${checkoutItems.length} ${checkoutItems.length > 1 ? 'items' : 'item'}`,
          actionText: 'Track Order',
          actionScreen: 'orders',
          actionParams: { highlightOrderId: rewardOrderNum, orderNumber: rewardOrderNum },
          metadata: {
            orderNumber: rewardOrderNum,
            productTitle: rewardTitle,
            ...(rewardImg ? { imageUrl: rewardImg } : {}),
          },
        });
        clearCart().catch(() => { });
        if (data?.fromMall === 'true' || data?.fromMall === true) {
          try { clearMallCart(); } catch { }
        }
        onNavigate?.('reward-order-placed', {
          step: 'order-placed',
          orderId: res.order_id || transactionSession.order_id,
          redemptionId: res.redemption_id,
          paymentId: res.customer_payment_id || transactionSession.payment_id,
          awb: (res as any).awb || null,
          shipwayOrderId: (res as any).shipway_order_id || res.order_id || transactionSession.order_id,
          shipwayShipmentId: (res as any).shipway_shipment_id || null,
          labelUrl: (res as any).label_url || null,
          carrier: res.courier || 'Standard Delivery',
          address: activeAddress?.fullAddr,
          total: `₹${grandTotalPayable.toFixed(2)} (Platform Fee) · ${ptsRequired.toLocaleString('en-IN')} Pts Burned`,
          paymentMethod: `${transactionSession.bank_name} Credit Card (•••• ${transactionSession.card_last4})`,
          item: typeof item === 'object' ? JSON.stringify(item) : item,
        });
      } else {
        setErrorMsg('Bank 3DS OTP verification failed. Please try again.');
      }
    }, async (err: any) => {
      setErrorMsg(describePaymentError(err, 'OTP authentication failed.'));
    }, async () => {
      setInfoMsg('');
      setRedeeming(false);
    });
  };

  const handlePaymentSuccess = (result: RazorpayCheckoutResult) => {
    setCheckoutOrder(null);
    setRedeeming(false);
    refreshWallet();
    refreshNotifications?.().catch(() => { });
    clearCart().catch(() => { });
    if (data?.fromMall === 'true' || data?.fromMall === true) {
      try { clearMallCart(); } catch { }
    }

    const usedCard = selectedCardIdx >= 0 ? cardsList[selectedCardIdx] : null;
    const rwData = result.rawResponse || {};
    const finalOrderId = rwData.order_id || result.order_id;
    const feePaid = Number(rwData.customer_fee_paid) || (checkoutOrder ? checkoutOrder.amount / 100 : grandTotalPayable);
    if (usedCard) {
      void recordCardPurchase(
        { id: usedCard.id, bankName: usedCard.bankName, last4: usedCard.last },
        feePaid
      );
    }
    const rewardImg = (item as any)?.image || (Array.isArray((item as any)?.images) ? (item as any).images[0] : '') || '';
    const rewardTitle = isMultiItemCheckout
      ? `${item?.title || 'Rewards Store Item'} +${checkoutItems.length - 1} more`
      : item?.title || 'Rewards Store Item';
    addNotification({
      category: 'orders',
      type: 'ORDER_PLACED',
      title: rewardTitle,
      desc: `Reward order placed · ${ptsRequired.toLocaleString('en-IN')} CI Pts • ${checkoutItems.length} ${checkoutItems.length > 1 ? 'items' : 'item'}`,
      actionText: 'Track Order',
      actionScreen: 'orders',
      actionParams: { highlightOrderId: finalOrderId, orderNumber: finalOrderId },
      metadata: {
        orderNumber: finalOrderId,
        productTitle: rewardTitle,
        ...(rewardImg ? { imageUrl: rewardImg } : {}),
      },
    });
    // While the backend is still placing it (202 processing), there is no redemption id yet.
    const finalRedemptionId = rwData.redemption_id;

    onNavigate?.('reward-order-placed', {
      step: 'order-placed',
      orderId: finalOrderId,
      redemptionId: finalRedemptionId,
      paymentId: result.payment_id,
      awb: rwData.awb || null,
      shipwayOrderId: rwData.shipway_order_id || finalOrderId,
      shipwayShipmentId: rwData.shipway_shipment_id || null,
      labelUrl: rwData.label_url || null,
      carrier: rwData.courier || 'Standard Delivery',
      address: activeAddress?.fullAddr || (activeAddress?.flatNo ? `${activeAddress.flatNo}, ${activeAddress.street || ''}, ${activeAddress.city || ''}` : ''),
      total: `₹${feePaid.toFixed(2)} (Platform Fee) · ₹${productValue} Product FREE via CI Points`,
      paymentMethod: checkoutCardLabel ? `${checkoutCardLabel} · Razorpay` : 'Razorpay Checkout',
      item: typeof item === 'object' ? JSON.stringify(item) : item,
    });
  };

  const handlePaymentFailure = (errorMessage: string, error?: unknown) => {
    setCheckoutOrder(null);
    setRedeeming(false);
    resetSlider();
    if (error && isApiError(error) && !error.body?.refunded) {
      handleRedemptionError(error);
      return;
    }
    if (errorMessage && !errorMessage.toLowerCase().includes('cancelled')) {
      setErrorMsg(errorMessage);
    }
    fetchBalance();
  };

  const itemImageUri = (item as any)?.image || (item as any)?.images?.[0] || (item as any)?.thumbnail || '';
  const heroCategoryLabel = String((item as any)?.cat || (item as any)?.category || 'REWARD')
    .replace(/PREMIUM\s+/i, '')
    .split(/\s+/)[0]
    .slice(0, 12)
    .toUpperCase();
  const rawColorVal =
    (item as any)?.selectedColor ||
    (item as any)?.colors?.[0]?.name ||
    (typeof (item as any)?.colors?.[0] === 'string' ? (item as any).colors[0] : '');
  const resolvedProductColor = String(rawColorVal || 'Classic').trim();
  const rawSizeVal =
    (item as any)?.selectedSize ||
    (Array.isArray((item as any)?.sizes) ? (item as any).sizes[0] : '');
  const resolvedProductSize = String(rawSizeVal || 'Standard').trim();
  const recipientFullName = `${inputFirstName} ${inputLastName}`.trim() || panName || 'Member';
  const hasAddressText = Boolean((inputAddress || activeAddress?.fullAddr || '').trim());

  if (!hasCheckoutItem) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#090A0B', '#0B0C0E', '#08090A']} style={StyleSheet.absoluteFill} />

        <TouchableOpacity
          style={[styles.floatingBackBtn, { top: insets.top + 26 }]}
          onPress={onBack}
          activeOpacity={0.78}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <CikkaIcon name="ChevronLeft" color="#FFFFFF" size={20} />
        </TouchableOpacity>

        <View style={styles.emptyCartWrap}>
          <View style={styles.emptyCartIconCircle}>
            <CikkaIcon name="ShoppingBag" size={34} color="#C084FC" />
          </View>
          <Text style={styles.emptyCartTitle}>Your C-Cart is empty</Text>
          <Text style={styles.emptyCartSub}>
            Select a product from the Reward Store to redeem with your CI Points.
          </Text>
          <TouchableOpacity
            style={styles.emptyCartBtn}
            onPress={() => (onBack ? onBack() : onNavigate?.('rewards'))}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={['#B67EF8', '#9855EC', '#7C3AED']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.emptyCartBtnGradient}
            >
              <Text style={styles.emptyCartBtnText}>Explore Reward Store</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Deep Charcoal Obsidian Surface */}
      <LinearGradient colors={['#090A0B', '#0B0C0E', '#08090A']} style={StyleSheet.absoluteFill} />

      {/* Top-Left Floating Back Button */}
      <TouchableOpacity
        style={[styles.floatingBackBtn, { top: insets.top + 26 }]}
        onPress={onBack}
        activeOpacity={0.78}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <CikkaIcon name="ChevronLeft" color="#FFFFFF" size={20} />
      </TouchableOpacity>

      {/* ─── FIXED UNSCROLLABLE TOP HERO SHOWCASE (Shrinks smoothly when keyboard opens) ─── */}
      <View style={[styles.fixedHeroWrap, { paddingTop: insets.top + 14 }]}>
        <Reanimated.View
          style={[styles.heroCard, heroAnimatedStyle]}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - heroCardWidth) > 1) setHeroCardWidth(w);
          }}
        >
          <LinearGradient
            colors={['#E5E7EB', '#D4D7DD', '#B8BCC4']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {isMultiItemCheckout ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={StyleSheet.absoluteFill}
              onMomentumScrollEnd={(e) => {
                const offsetX = e.nativeEvent.contentOffset.x;
                const idx = Math.round(offsetX / Math.max(1, heroCardWidth));
                setActiveHeroIdx(Math.max(0, Math.min(checkoutItems.length - 1, idx)));
              }}
            >
              {checkoutItems.map((ci, slideIdx) => {
                const slideUri = ci?.image || (Array.isArray(ci?.images) && ci.images[0]) || '';
                return (
                  <View key={`${ci?.id || 'item'}-${slideIdx}`} style={{ width: heroCardWidth, height: '100%' }}>
                    {slideUri ? (
                      <Image
                        source={{ uri: slideUri }}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    ) : (
                      <View style={[StyleSheet.absoluteFill, styles.heroFallbackBg]}>
                        <CikkaIcon name={ci?.icon || 'Package'} size={54} color="#374151" />
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          ) : itemImageUri ? (
            <Image
              source={{ uri: itemImageUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.heroFallbackBg]}>
              <CikkaIcon name={(item as any)?.icon || 'Package'} size={54} color="#374151" />
            </View>
          )}

          {isMultiItemCheckout ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(9, 9, 11, 0.58)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              {checkoutItems.map((_, dotIdx) => (
                <View
                  key={dotIdx}
                  style={{
                    width: dotIdx === activeHeroIdx ? 14 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: dotIdx === activeHeroIdx ? '#ffffff' : 'rgba(255,255,255,0.4)',
                  }}
                />
              ))}
              <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '700', marginLeft: 2 }}>
                {activeHeroIdx + 1}/{checkoutItems.length}
              </Text>
            </View>
          ) : null}

          {/* 4 Frosted Circular Product Detail Pills at bottom of Hero Image */}
          <Reanimated.View style={[styles.orbsRow, orbsAnimatedStyle]} pointerEvents="none">
            {[
              {
                label: 'Category',
                value: isMultiItemCheckout
                  ? String(activeHeroItem?.cat || activeHeroItem?.category || 'REWARD').toUpperCase()
                  : heroCategoryLabel,
                minScale: 0.7,
              },
              {
                label: 'Color',
                value: isMultiItemCheckout
                  ? activeHeroItem?.selectedColor || activeHeroItem?.color || 'Standard'
                  : resolvedProductColor,
                minScale: 0.68,
              },
              {
                label: 'Size',
                value: isMultiItemCheckout
                  ? activeHeroItem?.selectedSize || activeHeroItem?.size || 'Free'
                  : resolvedProductSize,
                minScale: 0.7,
              },
              {
                label: 'Value',
                value: isMultiItemCheckout
                  ? `₹${(Number(activeHeroItem?.price || activeHeroItem?.value || 0)).toLocaleString('en-IN')}`
                  : `₹${productValue.toLocaleString('en-IN')}`,
                minScale: 0.7,
              },
            ].map((orb) => (
              <View
                key={orb.label}
                style={[
                  styles.frostedOrb,
                  Platform.OS === 'android' && styles.frostedOrbAndroid,
                ]}
              >
                {Platform.OS === 'web' ? (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                      } as any,
                    ]}
                    pointerEvents="none"
                  />
                ) : Platform.OS === 'ios' ? (
                  <BlurView
                    intensity={22}
                    tint="default"
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                ) : null}
                <Text style={styles.orbLabel}>{orb.label}</Text>
                <Text
                  style={styles.orbValue}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={orb.minScale}
                >
                  {orb.value}
                </Text>
              </View>
            ))}
          </Reanimated.View>
        </Reanimated.View>
      </View>

      {/* ─── SCROLLABLE LOWER CHECKOUT SHEET ─── */}
      <ScrollView
        ref={checkoutScrollRef}
        style={styles.checkoutScroll}
        scrollEventThrottle={32}
        onScroll={(e) => {
          currentScrollYRef.current = e.nativeEvent.contentOffset.y;
        }}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom:
              currentKeyboardHeight > 0
                ? currentKeyboardHeight + 36
                : Math.max(insets.bottom + 112, Platform.OS === 'android' ? 132 : 118),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* ─── MAIN DARK SHEET CONTAINER (Image 1 Rounded Charcoal Panel) ─── */}
        <View style={styles.darkSheet}>
          <LinearGradient
            colors={['#17181B', '#121316', '#0F1012']}
            style={StyleSheet.absoluteFill}
          />

          {/* Centered Header Title: Total & Pay */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Total &amp; Pay</Text>
          </View>

          {/* Alert Banners */}
          {!rewardAvailable && (
            <View style={styles.errorAlertBanner}>
              <CikkaIcon name="AlertCircle" size={18} color="#EF4444" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.errorAlertTitle}>Not available to redeem</Text>
                <Text style={styles.errorAlertSub}>
                  {productUnavailable
                    ? 'This reward is no longer available. Please choose another one from the Reward Store.'
                    : 'This item is a preview and cannot be redeemed. Please choose a product from the Reward Store.'}
                </Text>
              </View>
            </View>
          )}

          {showWithdrawPrompt ? (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.errorAlertBanner}
              onPress={() =>
                router.push({ pathname: '/(main)/wallet', params: { tab: 'points', openWithdraw: '1' } } as any)
              }
            >
              <CikkaIcon name="AlertCircle" size={18} color="#F59E0B" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.errorAlertTitle}>Withdraw points from Rewards Wallet</Text>
                <Text style={styles.errorAlertSub}>
                  {`You have ${(effectiveCiPoints ?? 0).toLocaleString('en-IN')} CI Points. Your Rewards Wallet has ${walletOnlyPoints.toLocaleString('en-IN')} more. Withdraw points from Rewards Wallet to redeem this reward.`}
                </Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {balanceError && effectiveCiPoints === null ? (
            <View style={styles.errorAlertBanner}>
              <CikkaIcon name="AlertCircle" size={18} color="#EF4444" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.errorAlertTitle}>CI Points balance unavailable</Text>
                <Text style={styles.errorAlertSub}>{balanceError}</Text>
              </View>
            </View>
          ) : null}

          {/* ─── EMERGING NOTCHED METALLIC RECEIPT TICKET ─── */}
          <View style={styles.ticketWrapper}>
            {/* Recessed Dispenser Slot */}
            <View style={styles.ticketDispenserSlot} />

            {/* Receipt Paper emerging downward from slot */}
            <View style={styles.ticketCard}>
              <LinearGradient
                colors={['#282A2E', '#1F2124', '#18191C']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Top slot emergence inner shadow */}
              <LinearGradient
                colors={['rgba(0,0,0,0.72)', 'rgba(0,0,0,0)']}
                style={styles.ticketTopInnerShadow}
                pointerEvents="none"
              />

              <View style={styles.ticketBody}>
                {/* Line 1: Reward Item(s) */}
                {checkoutItems.map((ci, rowIdx) => {
                  const qty = Math.max(1, Number(ci?.qty || 1));
                  const lineVal = isMultiItemCheckout
                    ? Number(ci?.value) || Number(ci?.price || 0) * qty
                    : productValue;
                  return (
                    <View key={`${ci?.id || 'row'}-${rowIdx}`} style={styles.ticketItemRow}>
                      <View style={styles.ticketItemLeft}>
                        <Text style={styles.ticketItemName} numberOfLines={1}>
                          {ci?.title || item.title}
                        </Text>
                        <Text style={styles.ticketItemQty}> ×{qty}</Text>
                      </View>
                      <Text style={styles.ticketItemAmount}>
                        ₹{lineVal.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  );
                })}

                {/* Line 2: CI Points Redeemed */}
                <View style={styles.ticketItemRow}>
                  <Text style={styles.ticketLineLabel}>CI Points Redeemed</Text>
                  <Text style={styles.ticketLineGreen}>
                    -{ptsRequired.toLocaleString('en-IN')} pts
                  </Text>
                </View>

                {/* Line 3: Product Cash Price */}
                <View style={styles.ticketItemRow}>
                  <Text style={styles.ticketLineLabel}>Product Cash Price</Text>
                  <Text style={styles.ticketLineGreen}>100% FREE</Text>
                </View>

                {/* Line 4: Taxes & Processing Fee */}
                <View style={styles.ticketItemRow}>
                  <Text style={styles.ticketLineLabel}>Taxes &amp; Platform Fee</Text>
                  <Text style={styles.ticketItemAmount}>₹{platformFeeTotal.toFixed(2)}</Text>
                </View>

              </View>

              {/* Notched Dashed Tear Divider */}
              <View style={styles.ticketNotchRow}>
                <View style={styles.ticketNotchLeft} />
                <View style={styles.ticketDashLine}>
                  {Array.from({ length: 24 }).map((_, idx) => (
                    <View key={idx} style={styles.ticketDashSeg} />
                  ))}
                </View>
                <View style={styles.ticketNotchRight} />
              </View>

              {/* Total Footer inside Ticket */}
              <View style={styles.ticketTotalRow}>
                <Text style={styles.ticketTotalLabel}>Total</Text>
                <Text style={styles.ticketTotalValue}>₹{grandTotalPayable.toFixed(2)}</Text>
              </View>
            </View>
          </View>

          {/* ─── C-CART POLICY: no returns / exchanges, UPI & cards only ─── */}
          <View
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: 'rgba(248,113,113,0.35)',
              backgroundColor: 'rgba(248,113,113,0.08)',
              flexDirection: 'row',
              gap: 10,
            }}
          >
            <CikkaIcon name="AlertCircle" color="#F87171" size={18} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#FCA5A5', fontSize: 13, fontWeight: '700', marginBottom: 3 }}>
                No returns or exchanges
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 12, lineHeight: 17 }}>
                Products redeemed with CI Points can never be returned or exchanged. Your CI Points and the ₹11.79 fee are refunded only if the seller cancels or doesn't ship within 2 days. The ₹11.79 fee is payable by UPI or card only, and cashback can't be used on it.
              </Text>
            </View>
          </View>

          {/* ─── DELIVERY & CONTACT CAPSULE (Expandable + Saved Addresses Trigger) ─── */}
          <View style={styles.capsuleSectionCard}>
            <View style={styles.contactCapsuleTop}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.capsuleTitle}>
                  Deliver to {recipientFullName}
                </Text>
                <Text style={styles.capsuleSub} numberOfLines={hasAddressText ? 2 : 1}>
                  {hasAddressText
                    ? inputAddress || activeAddress?.fullAddr
                    : 'Tap the edit icon to add shipping address & details'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {addressesList.length > 0 && (
                  <TouchableOpacity
                    onPress={openAddressSheet}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  >
                    <Text style={styles.changeTextBtn}>Change</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setIsContactExpanded((prev) => !prev)}
                  activeOpacity={0.75}
                  style={styles.pencilIconBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  accessibilityLabel={isContactExpanded ? 'Finish editing address' : 'Edit delivery details'}
                >
                  {isContactExpanded ? (
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#C4B5FD" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="20 6 9 17 4 12" />
                    </Svg>
                  ) : (
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#E5E7EB" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </Svg>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {(isContactExpanded || !hasAddressText) && (
              <View style={styles.contactExpandedBody}>
                <View style={styles.hairlineDivider} />
                <View style={styles.contactFormContainer}>
                  <View
                    ref={(el) => { formFieldRefs.current.email = el; }}
                    style={styles.inputWrap}
                  >
                    <Text style={styles.inputFloatingLabel}>Your email</Text>
                    <TextInput
                      style={styles.underlineInput}
                      value={inputEmail}
                      onChangeText={setInputEmail}
                      onFocus={() => handleFieldFocus('email')}
                      placeholder="Your email"
                      placeholderTextColor="rgba(255, 255, 255, 0.25)"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  <View
                    ref={(el) => { formFieldRefs.current.phone = el; }}
                    style={styles.inputWrap}
                  >
                    <Text style={styles.inputFloatingLabel}>Contact number</Text>
                    <TextInput
                      style={styles.underlineInput}
                      value={inputPhone}
                      onChangeText={setInputPhone}
                      onFocus={() => handleFieldFocus('phone')}
                      placeholder="Contact number"
                      placeholderTextColor="rgba(255, 255, 255, 0.25)"
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.twoColRow}>
                    <View
                      ref={(el) => { formFieldRefs.current.firstName = el; }}
                      style={[styles.inputWrap, { flex: 1, marginRight: 14 }]}
                    >
                      <Text style={styles.inputFloatingLabel}>First name</Text>
                      <TextInput
                        style={styles.underlineInput}
                        value={inputFirstName}
                        onChangeText={setInputFirstName}
                        onFocus={() => handleFieldFocus('firstName')}
                        placeholder="First name"
                        placeholderTextColor="rgba(255, 255, 255, 0.25)"
                      />
                    </View>
                    <View
                      ref={(el) => { formFieldRefs.current.lastName = el; }}
                      style={[styles.inputWrap, { flex: 1 }]}
                    >
                      <Text style={styles.inputFloatingLabel}>Last name</Text>
                      <TextInput
                        style={styles.underlineInput}
                        value={inputLastName}
                        onChangeText={setInputLastName}
                        onFocus={() => handleFieldFocus('lastName')}
                        placeholder="Last name"
                        placeholderTextColor="rgba(255, 255, 255, 0.25)"
                      />
                    </View>
                  </View>

                  <View
                    ref={(el) => { formFieldRefs.current.address = el; }}
                    style={styles.inputWrap}
                  >
                    <Text style={styles.inputFloatingLabel}>Address</Text>
                    <TextInput
                      style={styles.underlineInput}
                      value={inputAddress}
                      onChangeText={setInputAddress}
                      onFocus={() => handleFieldFocus('address')}
                      placeholder="Flat, house no., building, street"
                      placeholderTextColor="rgba(255, 255, 255, 0.25)"
                    />
                  </View>

                  <View style={styles.twoColRow}>
                    <View
                      ref={(el) => { formFieldRefs.current.city = el; }}
                      style={[styles.inputWrap, { flex: 1, marginRight: 14 }]}
                    >
                      <Text style={styles.inputFloatingLabel}>City</Text>
                      <TextInput
                        style={styles.underlineInput}
                        value={inputCity}
                        onChangeText={setInputCity}
                        onFocus={() => handleFieldFocus('city')}
                        placeholder="City"
                        placeholderTextColor="rgba(255, 255, 255, 0.25)"
                      />
                    </View>
                    <View
                      ref={(el) => { formFieldRefs.current.pincode = el; }}
                      style={[styles.inputWrap, { flex: 1 }]}
                    >
                      <Text style={styles.inputFloatingLabel}>Zip/post code</Text>
                      <TextInput
                        style={styles.underlineInput}
                        value={inputPincode}
                        onChangeText={setInputPincode}
                        onFocus={() => handleFieldFocus('pincode')}
                        placeholder="Zip/post code"
                        placeholderTextColor="rgba(255, 255, 255, 0.25)"
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* ─── PAYMENT METHOD CAPSULE ─── */}
          <View style={styles.capsuleRow}>
            {cardsList[selectedCardIdx] ? (
              <View style={styles.bankLogoBox}>
                <Image
                  source={getBankOrBillerLogo(cardsList[selectedCardIdx].bankName, 'card')}
                  style={styles.bankLogoImg}
                  contentFit="contain"
                />
              </View>
            ) : (
              <View style={styles.paymentMethodIconWrap}>
                <CikkaIcon name="CreditCard" color="#C084FC" size={17} />
              </View>
            )}
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.capsuleTitle} numberOfLines={1}>
                {cardsList[selectedCardIdx]
                  ? `${cardsList[selectedCardIdx].bankName} •••• ${cardsList[selectedCardIdx].last}`
                  : 'Razorpay Secure Checkout'}
              </Text>
              <Text style={styles.capsuleSub} numberOfLines={1}>
                {cardsList[selectedCardIdx]
                  ? 'RBI Tokenized Card · Fee Checkout'
                  : 'UPI & Cards only'}
              </Text>
            </View>
            {cardsList.length > 1 && (
              <TouchableOpacity
                onPress={openCardSheet}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              >
                <Text style={styles.changeTextBtn}>Change</Text>
              </TouchableOpacity>
            )}
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* ─── FLOATING LAVENDER PURPLE SLIDE-TO-PAY BAR (Hides smoothly while typing) ─── */}
      <Reanimated.View
        style={[
          styles.bottomFloatingBar,
          { paddingBottom: Math.max(insets.bottom + 14, Platform.OS === 'android' ? 24 : 20) },
          bottomBarAnimatedStyle,
        ]}
        pointerEvents={currentKeyboardHeight > 0 ? 'none' : 'auto'}
      >
        <View
          style={[
            styles.sliderTrackWrap,
            (!hasSufficientPoints || !rewardAvailable) && styles.paymentBtnDisabled,
          ]}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0) setSliderTrackWidth(w);
          }}
        >
          <LinearGradient
            colors={['#B67EF8', '#9855EC', '#7C3AED']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.sliderTrackGradient}
          >
            {/* Centered Guide Label (fades smoothly while dragging) */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sliderLabelWrap,
                {
                  opacity: slideX.interpolate({
                    inputRange: [0, Math.max(1, maxDrag * 0.55)],
                    outputRange: [1, 0],
                    extrapolate: 'clamp',
                  }),
                },
              ]}
            >
              <Text style={styles.sliderLabelText} numberOfLines={1}>
                {!rewardAvailable
                  ? 'Not available to redeem'
                  : !hasSufficientPoints
                    ? balanceError && effectiveCiPoints === null
                      ? 'CI Points unavailable'
                      : effectiveCiPoints === null
                        ? 'Checking CI Points…'
                        : 'Not enough CI Points'
                    : `Slide to Pay ₹${grandTotalPayable.toFixed(2)}`}
              </Text>
            </Animated.View>

            {/* Draggable Sliding Knob (Locked visually & non-draggable until enough CI Points) */}
            <Animated.View
              style={[
                styles.sliderThumb,
                {
                  transform: [{ translateX: slideX }],
                },
              ]}
              {...slidePanResponder.panHandlers}
            >
              {redeeming ? (
                <ActivityIndicator color="#7C3AED" size="small" />
              ) : (
                <Svg
                  width={19}
                  height={19}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth={2.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Line x1="5" y1="12" x2="19" y2="12" />
                  <Polyline points="12 5 19 12 12 19" />
                </Svg>
              )}
            </Animated.View>
          </LinearGradient>
        </View>
      </Reanimated.View>

      {/* ── ADDRESS SELECTOR & ADD ADDRESS BOTTOM SHEET MODAL ── */}
      <Modal
        visible={addressSheetVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent={true}
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop
          blurIntensity={Platform.OS === 'ios' ? 25 : 18}
          darkness="rgba(5, 8, 6, 0.5)"
          inModal
          style={styles.sheetOverlay}
          onPress={closeAddressSheet}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            { paddingBottom: Math.max(insets.bottom + 14, Platform.OS === 'ios' ? 36 : 24) },
            {
              transform: [
                { translateY: addressSheetAnim },
                { translateY: keyboardShiftAnim },
              ],
            },
          ]}
        >
          <View style={[styles.otpSheetBottomSkirt, { backgroundColor: '#131517' }]} pointerEvents="none" />
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Select Delivery Address</Text>
              <Text style={styles.sheetSubtitle}>
                {panName ? `Delivery for ${panName}` : 'Choose or add address for physical delivery'}
              </Text>
            </View>
            <TouchableOpacity hitSlop={hitSlopFor(32)} onPress={closeAddressSheet} style={styles.sheetCloseBtn} activeOpacity={0.7}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: maxModalContentHeight }}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Saved Addresses List */}
            <View style={styles.addressListGap}>
              {addressesList.length === 0 && !showNewAddressForm ? (
                <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>No saved addresses found</Text>
                </View>
              ) : null}
              {addressesList.map((addr, idx) => {
                const isSelected = idx === selectedAddressIdx;
                return (
                  <TouchableOpacity
                    key={addr.id || `addr_${idx}`}
                    style={[styles.addrItem, isSelected ? styles.addrItemActive : styles.addrItemInactive]}
                    onPress={() => {
                      setSelectedAddressIdx(idx);
                      closeAddressSheet();
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.addrItemName}>{addr.name}</Text>
                      <Text style={styles.addrItemText}>{addr.fullAddr}</Text>
                      {addr.phone ? (
                        <Text style={styles.addrItemPhone}>
                          Contact: {(() => {
                            const digits = String(addr.phone).replace(/\D/g, '').slice(-10);
                            return digits ? `+91 ${digits}` : `+91 ${addr.phone}`;
                          })()}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                      {isSelected && <View style={styles.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Toggle Add Address Form */}
            {!showNewAddressForm ? (
              <TouchableOpacity
                style={styles.addAddressToggleBtn}
                onPress={() => setShowNewAddressForm(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.addAddressToggleText}>+ Add New Delivery Address</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.sheetForm}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={styles.newAddrHeading}>New Address Details</Text>
                  {addressesList.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setShowNewAddressForm(false)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.7}
                    >
                      <Text style={{ fontSize: 13, color: '#C4B5FD', fontWeight: '600' }}>Back to list</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={styles.sheetInput}
                  placeholder={panName ? `Full Name (${panName})` : "Full Name (as on ID)"}
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  value={addrFormName}
                  onChangeText={setAddrFormName}
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder={welcomePhone10 ? `Mobile (+91 ${welcomePhone10})` : '10-digit mobile number'}
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  keyboardType="phone-pad"
                  value={addrFormPhone}
                  onChangeText={(t) => setAddrFormPhone(normalizePhoneInput(t))}
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder="House/Flat No., Building Name"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  value={flatNo}
                  onChangeText={setFlatNo}
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder="Street / Locality / Sector"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  value={street}
                  onChangeText={setStreet}
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder="Landmark (Optional)"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  value={landmark}
                  onChangeText={setLandmark}
                />
                <View style={{ position: 'relative', justifyContent: 'center' }}>
                  <TextInput
                    style={[styles.sheetInput, pincodeLoading && { paddingRight: 40 }]}
                    placeholder="PIN Code"
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    keyboardType="numeric"
                    maxLength={6}
                    value={pincode}
                    onChangeText={(t) => {
                      const clean = t.replace(/\D/g, '').slice(0, 6);
                      setPincode(clean);
                      if (clean.length < 6) {
                        setPincodeError(null);
                        lastResolvedPincodeRef.current = '';
                        setCity('');
                        setAddrState('');
                      }
                    }}
                  />
                  {pincodeLoading && (
                    <ActivityIndicator
                      size="small"
                      color="#C4B5FD"
                      style={{ position: 'absolute', right: 14, top: 14 }}
                    />
                  )}
                </View>
                {pincodeError ? (
                  <Text style={{ fontSize: 12, color: '#FCA5A5', marginTop: -6, marginBottom: 8 }}>
                    {pincodeError}
                  </Text>
                ) : null}
                <View style={styles.inputRow}>
                  <View
                    style={[
                      styles.sheetInput,
                      { flex: 1, minWidth: 0, opacity: 0.78, justifyContent: 'center' },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 14,
                        color: city ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
                      }}
                    >
                      {city || 'City'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.sheetInput,
                      { flex: 1, minWidth: 0, opacity: 0.78, justifyContent: 'center' },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 14,
                        color: addrState ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
                      }}
                    >
                      {addrState || 'State'}
                    </Text>
                  </View>
                </View>

                {/* Save to Profile Toggle */}
                <TouchableOpacity
                  style={styles.consentRow}
                  onPress={() => setSaveToProfile(!saveToProfile)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, saveToProfile && styles.checkboxActive]}>
                    {saveToProfile && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.consentText}>Save address to profile for future orders</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sheetSaveBtn} onPress={handleSaveAddress} activeOpacity={0.88}>
                  <LinearGradient
                    colors={['#B67EF8', '#9855EC', '#7C3AED']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={styles.sheetSaveBtnGradient}
                  >
                    <Text style={styles.sheetSaveBtnText}>Save and Deliver Here</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </Modal>

      {/* ── SAVED TOKENIZED CREDIT CARDS SHEET MODAL ── */}
      <Modal
        visible={cardSheetVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent={true}
        onRequestClose={closeCardSheet}
      >
        <CikkaBlurBackdrop
          blurIntensity={Platform.OS === 'ios' ? 25 : 18}
          darkness="rgba(5, 8, 6, 0.65)"
          style={styles.sheetOverlay}
          onPress={closeCardSheet}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            { paddingBottom: Math.max(insets.bottom + 14, Platform.OS === 'ios' ? 36 : 24) },
            { transform: [{ translateY: cardSheetAnim }] },
          ]}
        >
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Select Saved Credit Card</Text>
              <Text style={styles.sheetSubtitle}>
                RBI Compliant Tokenized Cards (Route Platform Fee)
              </Text>
            </View>
            <TouchableOpacity hitSlop={hitSlopFor(36)} onPress={closeCardSheet} style={styles.closeBtn}>
              <CikkaIcon name="X" color="#fff" size={20} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
            {cardsList.map((card, idx) => {
              const isSelected = idx === selectedCardIdx;
              return (
                <TouchableOpacity
                  key={card.id || idx}
                  style={[styles.cardItemCard, isSelected && styles.cardItemActive]}
                  onPress={() => {
                    setSelectedCardIdx(idx);
                    closeCardSheet();
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.bankLogoBox}>
                    <Image
                      source={getBankOrBillerLogo(card.bankName, 'card')}
                      style={styles.bankLogoImg}
                      contentFit="contain"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.cardItemTitle}>{card.bankName} Credit Card</Text>
                    <Text style={styles.cardItemSub}>•••• {card.last}</Text>
                  </View>
                  <View style={[styles.cardRadioOuter, isSelected && styles.cardRadioOuterActive]}>
                    {isSelected && <View style={styles.cardRadioInner} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animated.View>
      </Modal>

      {/* ── BANK 3DS SECURE OTP MODAL (White Sheet Parity with Cikka Mall Checkout) ── */}
      <Modal
        visible={otpModalVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent={true}
        onRequestClose={closeOtpModal}
      >
        <CikkaBlurBackdrop onPress={closeOtpModal} />
        <View style={styles.otpModalBackdropWrap} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.otpModalSheet,
              {
                paddingBottom: Math.max(
                  Platform.OS === 'ios' ? 36 : 24,
                  insets.bottom + 14
                ),
                transform: [
                  { translateY: Animated.add(otpSheetAnim, keyboardShiftAnim) },
                ],
              },
            ]}
          >
            {/* Solid white bottom skirt extending below so no gap shows when lifted */}
            <View style={styles.otpSheetBottomSkirt} pointerEvents="none" />
            <View style={styles.otpSheetHandle} />

            <ScrollView
              style={{ maxHeight: maxModalContentHeight }}
              contentContainerStyle={{ paddingBottom: 12 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
              overScrollMode="never"
            >
              {/* Header with Bank Logo, NetSafe™ Badge & Close Button */}
              <View style={styles.otpModalHeader}>
                <View style={styles.otpAuthBadge}>
                  <Image
                    source={getBankOrBillerLogo(
                      transactionSession?.bank_name || cardsList[selectedCardIdx]?.bankName || 'HDFC Bank',
                      'card'
                    )}
                    style={styles.otpBankLogoImg}
                    contentFit="contain"
                  />
                  <View>
                    <Text style={styles.otpAuthBadgeText}>
                      {transactionSession?.bank_name || cardsList[selectedCardIdx]?.bankName || 'Bank'} NetSafe™
                    </Text>
                    <Text style={styles.otpSubBadgeText}>3D Secure 2.0 Challenge</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={styles.rbiBadge}>
                    <View style={styles.rbiDot} />
                    <Text style={styles.rbiText}>RBI Verified</Text>
                  </View>
                  <TouchableOpacity hitSlop={hitSlopFor(28)} onPress={closeOtpModal} activeOpacity={0.7} style={styles.otpCloseBtn}>
                    <Text style={styles.otpCloseBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Centered Instruction Details */}
              <View style={styles.otpInfoWrap}>
                <Text style={styles.otpMainTitle}>Enter Security OTP</Text>
                <Text style={styles.otpSubtitle}>
                  OTP sent by {transactionSession?.bank_name || cardsList[selectedCardIdx]?.bankName || 'Bank'} to registered mobile ending in •••• {transactionSession?.phone_last4 || ''}
                </Text>
                <Text style={styles.otpPayingAmount}>
                  Paying ₹{Number(transactionSession?.amount ?? grandTotalPayable).toFixed(2)} on{' '}
                  {transactionSession?.bank_name || cardsList[selectedCardIdx]?.bankName || 'Bank'} (••••{' '}
                  {transactionSession?.card_last4 || cardsList[selectedCardIdx]?.last || ''})
                </Text>
              </View>

              {/* 6 OTP Boxes */}
              <View style={styles.otpBoxesRow}>
                {otp.map((digit, i) => (
                  <TextInput
                    key={i}
                    ref={(el) => { otpInputs.current[i] = el; }}
                    style={styles.otpInputBox}
                    value={digit}
                    underlineColorAndroid="transparent"
                    selectionColor="#7c3aed"
                    onChangeText={(val) => {
                      const cleaned = val.replace(/[^0-9]/g, '');
                      if (cleaned.length > 1) {
                        const chars = cleaned.slice(0, 6).split('');
                        const nextArr = [...otp];
                        for (let k = 0; k < 6; k++) {
                          if (chars[k]) nextArr[k] = chars[k];
                        }
                        setOtp(nextArr);
                        if (nextArr.every((d) => d && d.trim() !== '')) {
                          Keyboard.dismiss();
                          later(() => {
                            handleVerifyBankOtp(nextArr.join(''));
                          }, 120);
                        } else {
                          const nextIdx = Math.min(chars.length, 5);
                          otpInputs.current[nextIdx]?.focus();
                        }
                        return;
                      }

                      const newOtp = [...otp];
                      newOtp[i] = cleaned ? cleaned[cleaned.length - 1] : '';
                      setOtp(newOtp);
                      if (cleaned && i < 5) {
                        otpInputs.current[i + 1]?.focus();
                      }
                      if (cleaned && newOtp.every((d) => d && d.trim() !== '')) {
                        Keyboard.dismiss();
                        later(() => {
                          handleVerifyBankOtp(newOtp.join(''));
                        }, 120);
                      }
                    }}
                    onKeyPress={({ nativeEvent }) => {
                      if (nativeEvent.key === 'Backspace' && !otp[i] && i > 0) {
                        otpInputs.current[i - 1]?.focus();
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={1}
                  />
                ))}
              </View>

              {/* Auto-fill and Resend Row */}
              <View style={styles.otpHelperRow}>
                <Text style={styles.otpHelperLeft}>Auto-filling bank OTP...</Text>
                <TouchableOpacity
                  onPress={() => setResendTimer(24)}
                  disabled={resendTimer > 0}
                  activeOpacity={0.7}
                >
                  <Text style={styles.otpHelperRight}>
                    {resendTimer > 0 ? `Resend OTP (${resendTimer}s)` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Inline Status / Error Message */}
              {errorMsg ? (
                <Text style={[styles.errorText, { marginVertical: 6 }]}>{errorMsg}</Text>
              ) : null}
              {infoMsg && !errorMsg ? (
                <Text style={[styles.errorText, { marginVertical: 6, color: '#7c3aed' }]}>{infoMsg}</Text>
              ) : null}

              {/* Solid Black Authorize Button */}
              <TouchableOpacity
                style={[styles.authorizeBtn, redeeming && styles.authorizeBtnDisabled]}
                onPress={() => handleVerifyBankOtp()}
                disabled={redeeming}
                activeOpacity={0.88}
              >
                {redeeming ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <>
                    <Text style={styles.authorizeBtnText}>
                      Authorize & Pay ₹{Number(transactionSession?.amount ?? grandTotalPayable).toFixed(2)}
                    </Text>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <Line x1="5" y1="12" x2="19" y2="12" />
                      <Polyline points="12 5 19 12 12 19" />
                    </Svg>
                  </>
                )}
              </TouchableOpacity>

              {/* Compliance Footer */}
              <View style={styles.otpFooterRow}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="11" width="18" height="11" rx="2" />
                  <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </Svg>
                <Text style={styles.otpFooterNotice}>
                  Verified by VISA • Mastercard Identity Check • 256-Bit Encrypted
                </Text>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Razorpay Checkout for the platform fee (native SDK, WebView fallback, or web) */}
      <RazorpayModal
        visible={!!checkoutOrder}
        order={checkoutOrder}
        productName={`Rewards Platform Fee · ${item.title}`}
        upiAndCardOnly
        description="Rewards Order Processing Fee (18% GST Incl.)"
        userName={panName}
        userEmail={userEmail}
        userPhone={activeAddress?.phone || welcomePhone || ''}
        verifyEndpoint="/rewards/confirm-redemption"
        verifyPayloadExtra={{
          productId: rewardProductId,
          ...(rewardVariantId ? { variantId: rewardVariantId } : {}),
          ...(isMultiItemCheckout ? { items: serializedRedemptionItems } : {}),
          product_name: isMultiItemCheckout
            ? `${item.title} +${checkoutItems.length - 1} more`
            : item.title,
          product_value: productValue,
          points_burned: ptsRequired,
          customer_name: `${inputFirstName} ${inputLastName}`.trim() || activeAddress?.name || panName || 'Customer',
          customer_email: inputEmail.trim() || userEmail,
          customer_phone: inputPhone.trim() || activeAddress?.phone || welcomePhone || '',
          delivery_address: inputAddress.trim() || activeAddress?.fullAddr || '',
          pincode: inputPincode.trim() || currentPincode || '',
          city: inputCity.trim() || activeAddress?.city || '',
          carrier_name: 'Standard Delivery',
          delivery_option: 'standard',
        }}
        onClose={() => {
          setCheckoutOrder(null);
          resetSlider();
        }}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0B' },

  emptyCartWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyCartIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(168, 85, 247, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyCartTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyCartSub: {
    fontSize: 13.5,
    color: 'rgba(255, 255, 255, 0.56)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    maxWidth: 280,
  },
  emptyCartBtn: {
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.38)',
  },
  emptyCartBtnGradient: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCartBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  fixedHeroWrap: {
    paddingHorizontal: 14,
  },
  checkoutScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
  },

  /* ── Top Product Image Hero Showcase (40% Screen Height) ── */
  heroCard: {
    width: '100%',
    borderRadius: 34,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingBottom: 14,
    justifyContent: 'flex-end',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  heroFallbackBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  frostedOrb: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 82,
    borderRadius: 41,
    overflow: 'hidden',
    backgroundColor: 'rgba(20, 22, 26, 0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  frostedOrbAndroid: {
    backgroundColor: 'rgba(24, 26, 30, 0.56)',
  },
  orbLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.84)',
    marginBottom: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  orbValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  /* ── Dark Rounded Main Panel ── */
  darkSheet: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  floatingBackBtn: {
    position: 'absolute',
    left: 26,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 22, 26, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    zIndex: 30,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },

  /* ── Ticket Slot & Emerging Notched Receipt ── */
  ticketWrapper: {
    marginBottom: 14,
  },
  ticketDispenserSlot: {
    height: 11,
    marginHorizontal: 4,
    borderRadius: 6,
    backgroundColor: '#050607',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  ticketCard: {
    marginHorizontal: 10,
    marginTop: -6,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 6,
  },
  ticketTopInnerShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
    zIndex: 2,
  },
  ticketBody: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 10,
    gap: 8,
  },
  ticketItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ticketItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  ticketItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  ticketItemQty: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.45)',
    fontWeight: '500',
  },
  ticketLineLabel: {
    fontSize: 13.5,
    color: 'rgba(255, 255, 255, 0.62)',
    fontWeight: '500',
  },
  ticketItemAmount: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  ticketLineGreen: {
    fontSize: 13.5,
    color: '#C084FC',
    fontWeight: '600',
  },
  ticketNotchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 18,
    marginVertical: 2,
  },
  ticketNotchLeft: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -10,
    backgroundColor: '#131417',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  ticketNotchRight: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginRight: -10,
    backgroundColor: '#131417',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  ticketDashLine: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  ticketDashSeg: {
    width: 5,
    height: 1.2,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  ticketTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 16,
  },
  ticketTotalLabel: {
    fontSize: 17.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  ticketTotalValue: {
    fontSize: 18.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* ── Sleek Dark Capsules Below Ticket (Use Points Toggle / Contact / Card) ── */
  capsuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1D21',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginBottom: 10,
  },
  capsuleSectionCard: {
    backgroundColor: '#1C1D21',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginBottom: 10,
  },
  contactCapsuleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  capsuleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  capsuleSub: {
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
    lineHeight: 16,
  },
  capsuleRightHint: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.72)',
    marginRight: 10,
  },
  greenSwitchTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    padding: 3,
    justifyContent: 'center',
  },
  greenSwitchTrackActive: {
    backgroundColor: '#A855F7',
  },
  greenSwitchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  greenSwitchThumbActive: {
    alignSelf: 'flex-end',
  },
  greenPillChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
  },
  greenPillChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#C4B5FD',
  },
  changeTextBtn: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#C4B5FD',
  },
  pencilIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactExpandedBody: {
    marginTop: 4,
  },
  hairlineDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 12,
  },
  contactFormContainer: {
    gap: 12,
    marginBottom: 4,
  },
  inputWrap: {
    marginBottom: 2,
  },
  inputFloatingLabel: {
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.45)',
    marginBottom: 2,
    fontWeight: '500',
  },
  underlineInput: {
    fontSize: 14,
    color: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
  },
  twoColRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentMethodIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(168, 85, 247, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankLogoBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankLogoImg: {
    width: 34,
    height: 34,
  },

  /* ── Error & Alert Banners ── */
  errorAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  errorAlertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EF4444',
    marginBottom: 2,
  },
  errorAlertSub: {
    fontSize: 11.5,
    color: '#FCA5A5',
    lineHeight: 15,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginTop: 6,
  },
  errorText: { color: '#F87171', fontSize: 13, textAlign: 'center', fontWeight: '600' },

  /* ── Floating Bottom Bar (Lavender Purple Slide-to-Pay Track) ── */
  bottomFloatingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 10,
    backgroundColor: 'rgba(9, 10, 11, 0.94)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  sliderTrackWrap: {
    width: '100%',
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.38)',
  },
  sliderTrackGradient: {
    height: 56,
    width: '100%',
    padding: 5,
    justifyContent: 'center',
    position: 'relative',
    borderRadius: 27,
  },
  sliderLabelWrap: {
    position: 'absolute',
    left: 56,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderLabelText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  sliderThumb: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentBtnDisabled: {
    opacity: 0.45,
  },
  paymentBtnTextDisabled: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CBD5E1',
  },

  // Bottom Sheet Modal Styles
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#131517',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
  },
  sheetSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressListGap: {
    gap: 10,
    marginBottom: 14,
  },
  addrItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  addrItemActive: {
    backgroundColor: 'transparent',
  },
  addrItemInactive: {
    backgroundColor: 'transparent',
  },
  addrItemName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#fff',
  },
  addrItemText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
    lineHeight: 16,
  },
  addrItemPhone: {
    fontSize: 11,
    color: '#C4B5FD',
    marginTop: 4,
    fontWeight: '600',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: 'transparent',
    backgroundColor: '#A855F7',
  },
  radioDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#fff',
  },
  addAddressToggleBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#1C1D21',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  sheetForm: {
    gap: 10,
    marginTop: 6,
  },
  newAddrHeading: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  sheetInput: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    color: '#fff',
    backgroundColor: '#1C1D21',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    marginBottom: 6,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C1D21',
  },
  checkboxActive: {
    backgroundColor: '#A855F7',
    borderColor: 'transparent',
  },
  checkmark: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 13,
  },
  consentText: {
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '500',
  },
  sheetSaveBtn: {
    borderRadius: 26,
    overflow: 'hidden',
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.36)',
  },
  sheetSaveBtnGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSaveBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#fff',
  },

  /* ── Card Picker Modal Items ── */
  cardItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  cardItemActive: {
    backgroundColor: 'transparent',
  },
  cardItemIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  cardItemSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
  },
  cardRadioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardRadioOuterActive: {
    borderColor: '#A855F7',
  },

  /* ── 3DS Bank OTP Modal (White Sheet Parity with Cikka Mall Checkout) ── */
  otpModalBackdropWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  otpModalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    paddingTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  otpSheetBottomSkirt: {
    position: 'absolute',
    bottom: -1200,
    left: 0,
    right: 0,
    height: 1200,
    backgroundColor: '#ffffff',
  },
  otpSheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 10,
  },
  otpModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 14,
    marginBottom: 14,
  },
  otpAuthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  otpBankLogoImg: {
    width: 32,
    height: 32,
    borderRadius: 7,
  },
  otpAuthBadgeText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  otpSubBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#7c3aed',
  },
  rbiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rbiDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  rbiText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  otpCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpCloseBtnText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '700',
  },
  otpInfoWrap: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  otpMainTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  otpSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  otpPayingAmount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#7c3aed',
    marginTop: 4,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  otpInputBox: {
    flex: 1,
    minWidth: 0,
    maxWidth: 44,
    height: 52,
    paddingHorizontal: 0,
    borderRadius: 14,
    borderWidth: 0,
    borderColor: 'transparent',
    backgroundColor: '#f1f5f9',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '900',
    color: '#09090b',
    outlineStyle: 'none' as any,
    outlineWidth: 0,
  },
  otpHelperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  otpHelperLeft: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94a3b8',
  },
  otpHelperRight: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7c3aed',
  },
  authorizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#09090b',
    marginTop: 12,
  },
  authorizeBtnDisabled: {
    opacity: 0.6,
  },
  authorizeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  otpFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
  },
  otpFooterNotice: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetScroll: {
    maxHeight: 340,
    marginTop: 8,
  },
  cardRadioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#A855F7',
  },
});
