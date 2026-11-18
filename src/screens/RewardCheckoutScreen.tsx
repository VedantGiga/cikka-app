import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  Modal,
  TextInput,
  Keyboard,
  Dimensions,
  Easing,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import { RazorpayModal, RazorpayCheckoutResult } from '@/components/RazorpayModal';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { useAddress } from '@/context/AddressContext';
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
import Svg, { Path, Rect, Circle, Line, Polyline } from 'react-native-svg';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  const [redeeming, setRedeeming] = useState(false);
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

  // ── DELIVERY SPEED (Standard FREE vs Express 2-Day ₹50) ──
  const [deliveryOption, setDeliveryOption] = useState<'standard' | 'express'>('standard');

  // ── SAVED TOKENIZED CREDIT CARDS & 3DS FLOW ──
  const [cardsList, setCardsList] = useState<CardItem[]>([]);
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(0);
  const [cardSheetVisible, setCardSheetVisible] = useState(false);
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otp, setOtp] = useState(['4', '8', '2', '9', '1', '0']);
  const [resendTimer, setResendTimer] = useState(24);
  const [transactionSession, setTransactionSession] = useState<any>(null);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const cardSheetAnim = useRef(new Animated.Value(600)).current;
  const otpSheetAnim = useRef(new Animated.Value(600)).current;

  // Authenticated user profile (NSDL PAN verified name & Welcome screen phone)
  const { user } = useAuth();
  const { refreshWallet } = useWallet();
  const panName = user?.name || '';
  const welcomePhone = user?.phone || '';
  const userEmail = user?.email || 'customer@cikka.club';

  // ── DYNAMIC ADDRESSES STATE (Connected to Profile & Saved Delivery Addresses) ──
  const { addresses: contextAddresses, saveAddress: contextSaveAddress, refreshAddresses } = useAddress();
  const [addressesList, setAddressesList] = useState<AddressItem[]>([]);

  // Refresh saved addresses on screen mount
  useEffect(() => {
    refreshAddresses().catch(() => {});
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
  const addressSheetAnim = useRef(new Animated.Value(600)).current;

  // Keyboard avoidance
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;
  const [currentKeyboardHeight, setCurrentKeyboardHeight] = useState(0);

  // New address form fields
  const [addrFormName, setAddrFormName] = useState(panName);
  const [addrFormPhone, setAddrFormPhone] = useState(welcomePhone);
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [saveToProfile, setSaveToProfile] = useState(true);

  // Sync profile details when AuthContext finishes loading
  useEffect(() => {
    if (panName) {
      setAddrFormName((prev) => (!prev ? panName : prev));
    }
    if (welcomePhone) {
      setAddrFormPhone((prev) => (!prev || prev === '9876543210' || prev === '9876549812' ? welcomePhone : prev));
    }
  }, [panName, welcomePhone]);

  // Keyboard listeners for Bottom Sheet Shift
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const h = e.endCoordinates.height;
        setCurrentKeyboardHeight(h);
        const shiftAmount = -Math.max(0, h - (Platform.OS === 'ios' ? 24 : 16));
        if (Platform.OS === 'android') {
          keyboardShiftAnim.setValue(shiftAmount);
        } else {
          Animated.timing(keyboardShiftAnim, {
            toValue: shiftAmount,
            duration: e?.duration || 250,
            useNativeDriver: true,
            easing: Easing.out(Easing.quad),
          }).start();
        }
      }
    );

    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      (e) => {
        setCurrentKeyboardHeight(0);
        Animated.timing(keyboardShiftAnim, {
          toValue: 0,
          duration: Platform.OS === 'ios' ? (e.duration || 250) : 200,
          useNativeDriver: true,
          easing: Easing.out(Easing.quad),
        }).start();
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // ── Dynamic User Addresses are driven directly by AddressContext (connected with Profile Saved Addresses) ──

  // ── Fetch the signed-in user's CI Points (GET /rewards/balance, user token; no phone) ──
  const fetchBalance = React.useCallback(async () => {
    try {
      setLoadingPoints(true);
      const res = await apiRequest<{ success: boolean; ci_points?: number; source?: string }>('/rewards/balance');
      if (res.success && typeof res.ci_points === 'number') {
        setUserCiPoints(res.ci_points);
        setBalanceError('');
      }
    } catch (err: any) {
      setUserCiPoints(null);
      setBalanceError(
        isApiError(err) && err.status === 401
          ? 'Please sign in to redeem CI Points.'
          : 'Could not load your CI Points balance. Please try again.'
      );
      console.warn(`[Rewards Balance Fetch Notice] ${err.message}`);
    } finally {
      setLoadingPoints(false);
    }
  }, []);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance, user?.id]);

  // ── Fetch Tokenized Saved Cards ──
  useEffect(() => {
    let isMounted = true;
    const fetchSavedCards = async () => {
      try {
        const res = await apiRequest<{ success: boolean; cards?: any[] }>('/cards/saved');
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
          setCardsList(mapped);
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

  const openAddressSheet = () => {
    if (addressesList.length === 0) {
      setShowNewAddressForm(true);
    } else {
      setShowNewAddressForm(false);
    }
    setCurrentKeyboardHeight(0);
    keyboardShiftAnim.setValue(0);
    setAddressSheetVisible(true);
    Animated.spring(addressSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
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
    const resolvedPhone = addrFormPhone.trim() || welcomePhone || '';
    const cleanPincode = pincode.trim();
    const cleanCity = city.trim();

    const fullAddr = [
      flatNo,
      street,
      landmark ? `Near ${landmark}` : '',
      cleanCity,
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

  if (data?.item) {
    if (typeof data.item === 'object') {
      item = { ...item, ...data.item };
    } else if (typeof data.item === 'string') {
      try {
        const parsed = JSON.parse(data.item);
        if (parsed && typeof parsed === 'object') {
          item = { ...item, ...parsed };
        }
      } catch (e) {
        // Safe fallback
      }
    }
  }

  // Only rewards backed by an ACTIVE database product can be redeemed (no demo catalogue ids).
  const rewardProductId = isDbProductId((item as any)?.id) ? String((item as any).id) : null;
  const rewardVariantId = resolveVariantId(
    { variants: (item as any)?.variants },
    (item as any)?.selectedSize,
    (item as any)?.selectedColor
  );
  const rewardAvailable = !!rewardProductId && !productUnavailable;

  // Display values; canonical ratio: 6 CI Points = ₹1 with seller commission discount factor.
  const commRate = (item as any)?.isSpecialSeller
    ? SPECIAL_SELLER_COMMISSION_RATE
    : (item as any)?.commissionRate || NORMAL_SELLER_COMMISSION_RATE;
  const rawPtsNum = Number(item.ptsNum || String(item.pts || '').replace(/[^0-9]/g, '')) || 0;
  const ptsRequired = serverPoints ?? rawPtsNum;
  const productValue =
    serverValue ??
    (Number(data?.mrpValue) ||
      Number((item as any)?.mrpPrice) ||
      Number((item as any)?.price) ||
      (rawPtsNum ? calculatePointsPurchasingPower(rawPtsNum, commRate) : 0));
  const hasSufficientPoints = userCiPoints === null ? true : userCiPoints >= ptsRequired;

  // Fee shown before the order exists (server constants: ₹9.99 + 18% GST, +₹50 express);
  // the amount charged is the Razorpay order the backend creates.
  const platformFeeTotal = 11.79;
  const expressDeliveryFee = deliveryOption === 'express' ? 50.00 : 0.00;
  const grandTotalPayable = Number((platformFeeTotal + expressDeliveryFee).toFixed(2));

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
    setTimeout(() => {
      otpInputs.current[0]?.focus();
    }, 200);
  };

  const closeOtpModal = () => {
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

  /** Shipping + reward fields shared by pay-with-card and initiate-redemption. */
  const buildRedemptionBody = () => ({
    productId: rewardProductId,
    ...(rewardVariantId ? { variantId: rewardVariantId } : {}),
    // Sent so the server can tell us when the price moved (409 PRICE_CHANGED)
    pointsRequired: ptsRequired,
    is_express: deliveryOption === 'express',
    delivery_option: deliveryOption,
    customer_name: activeAddress?.name || panName || 'Customer',
    customer_phone: activeAddress?.phone || welcomePhone || '',
    customer_email: userEmail,
    delivery_address: activeAddress?.fullAddr || '',
    pincode: currentPincode || '',
    city: activeAddress?.city || '',
  });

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
      return;
    }
    if (userCiPoints === null) {
      setErrorMsg(balanceError || 'Checking your CI Points balance…');
      if (!loadingPoints) fetchBalance();
      return;
    }
    if (!hasSufficientPoints) {
      setErrorMsg(`You need ${(ptsRequired - userCiPoints).toLocaleString('en-IN')} more CI Points to redeem this reward.`);
      return;
    }
    if (!activeAddress || !activeAddress.fullAddr) {
      setErrorMsg('Please add or select a delivery address to receive your reward.');
      setShowNewAddressForm(true);
      openAddressSheet();
      return;
    }

    const selectedCard = cardsList[selectedCardIdx] || cardsList[0];
    setRedeeming(true);
    try {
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
    } catch (err: any) {
      handleRedemptionError(err);
    } finally {
      setRedeeming(false);
    }
  };

  const handleVerifyBankOtp = async (otpOverride?: string) => {
    if (!transactionSession) return;
    const enteredOtp = (typeof otpOverride === 'string' ? otpOverride : otp.join('')).trim();
    if (enteredOtp.length < 4) {
      setErrorMsg('Please enter the complete 6-digit bank security OTP.');
      return;
    }
    setRedeeming(true);
    setErrorMsg('');
    try {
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
          product_name: item.title,
          product_value: productValue,
          points_burned: ptsRequired,
          customer_name: activeAddress?.name || panName || 'Customer',
          customer_email: userEmail,
          customer_phone: activeAddress?.phone || welcomePhone || '',
          delivery_address: activeAddress?.fullAddr || '',
          pincode: currentPincode || '',
          city: activeAddress?.city || '',
          pickup_pincode: '122008',
          carrier_name: deliveryOption === 'express' ? '36-Hr Priority Air Express' : 'Standard Express Delivery',
          is_express: deliveryOption === 'express',
          delivery_option: deliveryOption,
        },
        { onProcessing: () => setInfoMsg(PAYMENT_CONFIRMING_MESSAGE) }
      );

      if (res.success && res.verified) {
        setInfoMsg('');
        closeOtpModal();
        refreshWallet();
        onNavigate?.('reward-order-placed', {
          step: 'order-placed',
          orderId: res.order_id || transactionSession.order_id,
          redemptionId: res.redemption_id,
          paymentId: res.customer_payment_id || transactionSession.payment_id,
          carrier: deliveryOption === 'express' ? '36-Hr Priority Air Express' : (res.courier || 'Standard Express Delivery'),
          address: activeAddress?.fullAddr,
          total: `₹${grandTotalPayable.toFixed(2)} (${deliveryOption === 'express' ? '₹11.79 Platform + ₹50 Express' : 'Platform Fee'}) · ${ptsRequired.toLocaleString('en-IN')} Pts Burned`,
          paymentMethod: `${transactionSession.bank_name} Credit Card (•••• ${transactionSession.card_last4})`,
          item: typeof item === 'object' ? JSON.stringify(item) : item,
        });
      } else {
        setErrorMsg('Bank 3DS OTP verification failed. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(describePaymentError(err, 'OTP authentication failed.'));
    } finally {
      setInfoMsg('');
      setRedeeming(false);
    }
  };

  const handlePaymentSuccess = (result: RazorpayCheckoutResult) => {
    setCheckoutOrder(null);
    setRedeeming(false);
    refreshWallet();

    const rwData = result.rawResponse || {};
    const finalOrderId = rwData.order_id || result.order_id;
    // While the backend is still placing it (202 processing), there is no redemption id yet.
    const finalRedemptionId = rwData.redemption_id;
    const feePaid = Number(rwData.customer_fee_paid) || (checkoutOrder ? checkoutOrder.amount / 100 : grandTotalPayable);

    onNavigate?.('reward-order-placed', {
      step: 'order-placed',
      orderId: finalOrderId,
      redemptionId: finalRedemptionId,
      paymentId: result.payment_id,
      carrier: rwData.courier || 'Standard Express Delivery',
      address: activeAddress?.fullAddr || (activeAddress?.flatNo ? `${activeAddress.flatNo}, ${activeAddress.street || ''}, ${activeAddress.city || ''}` : ''),
      total: `₹${feePaid.toFixed(2)} (${feePaid > platformFeeTotal ? '₹11.79 Platform + ₹50 Express' : 'Platform Fee'}) · ₹${productValue} Product FREE via CI Points`,
      paymentMethod: checkoutCardLabel ? `${checkoutCardLabel} · Razorpay` : 'Razorpay Checkout',
      item: typeof item === 'object' ? JSON.stringify(item) : item,
    });
  };

  const handlePaymentFailure = (errorMessage: string, error?: unknown) => {
    setCheckoutOrder(null);
    setRedeeming(false);
    if (error && isApiError(error) && !error.body?.refunded) {
      handleRedemptionError(error);
      return;
    }
    if (errorMessage && !errorMessage.toLowerCase().includes('cancelled')) {
      setErrorMsg(errorMessage);
    }
    fetchBalance();
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#170F2B', '#090510', '#060309']} style={StyleSheet.absoluteFill} />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Redeem Reward</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 100, Platform.OS === 'android' ? 148 : 128) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ORDER SUMMARY */}
        <Text style={styles.sectionLabel}>ORDER SUMMARY</Text>
        <View style={styles.orderSummaryCard}>
          <View style={styles.productThumbBox}>
            <CikkaIcon name={item.icon || 'Package'} size={32} color="#A78BFA" />
          </View>
          <View style={styles.productInfoArea}>
            <Text style={styles.brandText}>{item.cat || 'CIKKA REWARDS PARTNER'}</Text>
            <Text style={styles.productTitleText} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.ptsRow}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.ptsText}>{item.pts || '1,000 pts'}</Text>
              <Text style={styles.mrpText}>(₹{productValue.toLocaleString('en-IN')} Value)</Text>
            </View>
          </View>
        </View>

        {/* CIKKA CORPORATE FUNDING BADGE */}
        <View style={styles.fundingBadgeCard}>
          <View style={styles.fundingDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.fundingTitle}>100% Cikka Corporate Funded</Text>
            <Text style={styles.fundingSub}>
              Cikka purchases this physical item directly from the verified merchant partner using corporate funds on your behalf.
            </Text>
          </View>
        </View>

        {/* REWARD NOT AVAILABLE (demo item or product withdrawn) */}
        {!rewardAvailable && (
          <View style={styles.errorAlertBanner}>
            <CikkaIcon name="AlertCircle" size={20} color="#EF4444" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.errorAlertTitle}>Not available to redeem</Text>
              <Text style={styles.errorAlertSub}>
                {productUnavailable
                  ? 'This reward is no longer available. Please choose another one from the Reward Store.'
                  : 'This item is a preview and cannot be redeemed. Please choose a product from the Reward Store.'}
              </Text>
            </View>
          </View>
        )}

        {/* BALANCE COULD NOT BE LOADED (e.g. signed out) */}
        {balanceError && userCiPoints === null ? (
          <View style={styles.errorAlertBanner}>
            <CikkaIcon name="AlertCircle" size={20} color="#EF4444" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.errorAlertTitle}>CI Points balance unavailable</Text>
              <Text style={styles.errorAlertSub}>{balanceError}</Text>
            </View>
          </View>
        ) : null}

        {/* INSUFFICIENT POINTS ALERT BANNER */}
        {userCiPoints !== null && !hasSufficientPoints && (
          <View style={styles.errorAlertBanner}>
            <CikkaIcon name="AlertCircle" size={20} color="#EF4444" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.errorAlertTitle}>Not enough CI Points</Text>
              <Text style={styles.errorAlertSub}>
                Your balance: {userCiPoints.toLocaleString('en-IN')} pts • Required: {ptsRequired.toLocaleString('en-IN')} pts (Shortfall: {(ptsRequired - userCiPoints).toLocaleString('en-IN')} pts)
              </Text>
            </View>
          </View>
        )}

        {/* POINTS & PAYMENT BREAKDOWN CARD */}
        <LinearGradient
          colors={['#1E1433', '#120B20']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pointsCard}
        >
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Product Value (Gross MRP)</Text>
            <Text style={styles.breakdownVal}>₹{productValue.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>CI Points Redeemed</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.breakdownPtsVal}>-{ptsRequired.toLocaleString('en-IN')} pts</Text>
            </View>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Product Cash Price</Text>
            <Text style={styles.freeGreenVal}>₹0 – 100% FREE</Text>
          </View>

          <View style={styles.dividerLine} />

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Customer Platform Fee</Text>
            <Text style={styles.breakdownVal}>₹9.99</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>GST on Platform Fee (18%)</Text>
            <Text style={styles.breakdownVal}>₹1.80</Text>
          </View>

          {deliveryOption === 'express' && (
            <View style={styles.breakdownRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap', marginRight: 8 }}>
                <Text style={styles.breakdownLabel}>Express 2-Day Delivery</Text>
                <View style={styles.twoDayPill}>
                  <Text style={styles.twoDayPillText}>AIR PRIORITY</Text>
                </View>
              </View>
              <Text style={styles.breakdownVal}>+₹50.00</Text>
            </View>
          )}

          <View style={styles.breakdownRowGrand}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={styles.payableLabel}>Total Amount Payable</Text>
              <Text style={styles.payableSub}>
                {deliveryOption === 'express' ? '₹11.79 Platform + ₹50 Express' : 'Direct Cikka S2S Payment'}
              </Text>
            </View>
            <Text style={styles.payableVal}>₹{grandTotalPayable.toFixed(2)}</Text>
          </View>
        </LinearGradient>

        {/* DELIVERY SPEED */}
        <Text style={styles.sectionLabel}>DELIVERY SPEED</Text>
        <View style={styles.deliverySpeedCol}>
          {/* Standard Delivery */}
          <TouchableOpacity
            style={[
              styles.deliveryOptionCard,
              deliveryOption === 'standard' ? styles.deliveryOptionActive : styles.deliveryOptionInactive,
            ]}
            onPress={() => setDeliveryOption('standard')}
            activeOpacity={0.85}
          >
            <View style={[styles.optionRadioOuter, deliveryOption === 'standard' && styles.optionRadioOuterActive]}>
              {deliveryOption === 'standard' && <View style={styles.optionRadioInner} />}
            </View>
            <View style={styles.optionContentArea}>
              <View style={styles.optionHeaderRow}>
                <Text style={styles.optionTitle}>Standard Delivery</Text>
                <View style={styles.freeBadgeWrap}>
                  <Text style={styles.optionFreeBadge}>FREE</Text>
                </View>
              </View>
              <Text style={styles.optionSubtitle}>Estimated delivery: 3–5 Business Days</Text>
            </View>
          </TouchableOpacity>

          {/* Express 2-Day Delivery */}
          <TouchableOpacity
            style={[
              styles.deliveryOptionCard,
              deliveryOption === 'express' ? styles.deliveryOptionActive : styles.deliveryOptionInactive,
            ]}
            onPress={() => setDeliveryOption('express')}
            activeOpacity={0.85}
          >
            <View style={[styles.optionRadioOuter, deliveryOption === 'express' && styles.optionRadioOuterActive]}>
              {deliveryOption === 'express' && <View style={styles.optionRadioInner} />}
            </View>
            <View style={styles.optionContentArea}>
              <View style={styles.optionHeaderRow}>
                <View style={styles.optionTitleWithBadge}>
                  <Text style={styles.optionTitle}>Express 2-Day</Text>
                  <View style={styles.twoDayBadge}>
                    <Text style={styles.twoDayBadgeText}>2 DAYS</Text>
                  </View>
                </View>
                <View style={styles.priceBadgeWrap}>
                  <Text style={styles.optionPriceBadge}>+₹50.00</Text>
                </View>
              </View>
              <Text style={styles.optionSubtitle}>Guaranteed delivery within 2 days</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* DELIVERY ADDRESS */}
        <Text style={styles.sectionLabel}>DELIVERY ADDRESS</Text>
        <View style={styles.deliveryAddressCard}>
          <View style={styles.addressHeaderRow}>
            <View style={styles.locationPinBox}>
              <CikkaIcon name="MapPin" color="#A78BFA" size={16} />
            </View>
            <Text style={styles.addressTitle}>
              {activeAddress ? (activeAddress.name || 'Home Delivery') : 'Delivery Location'}
            </Text>
            {activeAddress ? (
              <TouchableOpacity activeOpacity={0.7} onPress={openAddressSheet}>
                <Text style={styles.changeBtnText}>Change</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {activeAddress ? (
            <View style={{ marginTop: 8 }}>
              <Text style={styles.addressText}>{activeAddress.fullAddr}</Text>
              {(activeAddress.phone || welcomePhone) ? (
                <Text style={styles.addressPhoneText}>
                  Contact: {(() => {
                    const digits = String(activeAddress.phone || welcomePhone || '').replace(/\D/g, '').slice(-10);
                    return digits ? `+91 ${digits}` : `+91 ${activeAddress.phone || welcomePhone}`;
                  })()}
                </Text>
              ) : null}
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setShowNewAddressForm(true);
                openAddressSheet();
              }}
              activeOpacity={0.8}
              style={styles.addAddressPromptBtn}
            >
              <View style={styles.addPromptIconWrap}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth={2.5}>
                  <Line x1="12" y1="5" x2="12" y2="19" />
                  <Line x1="5" y1="12" x2="19" y2="12" />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addAddressPromptTitle}>Add Delivery Address</Text>
                <Text style={styles.addAddressPromptSub}>
                  {panName ? `Deliver reward to ${panName}` : 'Add your home or office address to receive this reward'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* PAYMENT METHOD: SAVED TOKENIZED CREDIT CARD */}
        <Text style={styles.sectionLabel}>PAYMENT METHOD</Text>
        <View style={styles.cardSelectCard}>
          <View style={styles.cardSelectHeader}>
            <View style={styles.cardIconBox}>
              <CikkaIcon name="CreditCard" color="#A78BFA" size={18} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={styles.cardSelectTitle} numberOfLines={1}>
                {cardsList[selectedCardIdx]
                  ? `${cardsList[selectedCardIdx].bankName} Credit Card`
                  : 'Tokenized Credit Card'}
              </Text>
              <Text style={styles.cardSelectSub} numberOfLines={2}>
                {cardsList[selectedCardIdx]
                  ? `•••• •••• •••• ${cardsList[selectedCardIdx].last} · RBI CoF Tokenized`
                  : 'Pay Platform Fee directly via saved card'}
              </Text>
            </View>
            {cardsList.length > 1 && (
              <TouchableOpacity onPress={openCardSheet} activeOpacity={0.7}>
                <Text style={styles.changeBtnText}>Change</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ERROR MESSAGE IF ANY */}
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* STICKY BOTTOM ACTION BUTTON (RESPONSIVE TO ANDROID NAV BAR) */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24) }]}>
        <TouchableOpacity
          style={[styles.confirmBtnWrap, (!hasSufficientPoints || !rewardAvailable) && styles.confirmBtnDisabled]}
          onPress={handleStartRedemption}
          disabled={redeeming || !hasSufficientPoints || !rewardAvailable}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={!hasSufficientPoints || !rewardAvailable ? ['#475569', '#334155'] : ['#7C3AED', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmBtnGradient}
          >
            {redeeming ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : !rewardAvailable || !hasSufficientPoints ? (
              <>
                <Text style={styles.confirmBtnTextDisabled} numberOfLines={1}>
                  {!rewardAvailable ? 'Not available to redeem' : 'Not enough CI Points'}
                </Text>
                <CikkaIcon name="AlertCircle" color="#94A3B8" size={18} />
              </>
            ) : (
              <>
                <Text style={styles.confirmBtnText} numberOfLines={1} adjustsFontSizeToFit>
                  Pay Platform Fee (₹{grandTotalPayable.toFixed(2)}) & Redeem
                </Text>
                <CikkaIcon name="CheckCircle2" color="#fff" size={18} />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ── ADDRESS SELECTOR & ADD ADDRESS BOTTOM SHEET MODAL ── */}
      <Modal
        visible={addressSheetVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop
          blurIntensity={Platform.OS === 'ios' ? 25 : 18}
          darkness="rgba(10, 8, 20, 0.45)"
          style={styles.sheetOverlay}
          onPress={closeAddressSheet}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              transform: [
                { translateY: addressSheetAnim },
                { translateY: keyboardShiftAnim },
              ],
            },
          ]}
        >
            {/* Header */}
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Delivery Address</Text>
                <Text style={styles.sheetSubtitle}>
                  {panName ? `Delivery for ${panName}` : 'Choose or add address for physical delivery'}
                </Text>
              </View>
              <TouchableOpacity onPress={closeAddressSheet} style={styles.sheetCloseBtn} activeOpacity={0.7}>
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
                        <Text style={{ fontSize: 13, color: '#7c3aed', fontWeight: '600' }}>Back to list</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <TextInput
                    style={styles.sheetInput}
                    placeholder={panName ? `Full Name (${panName})` : "Full Name (as on ID / PAN)"}
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    value={addrFormName}
                    onChangeText={setAddrFormName}
                  />
                  <TextInput
                    style={styles.sheetInput}
                    placeholder={welcomePhone ? `Mobile (+91 ${welcomePhone})` : "Mobile Phone Number"}
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    keyboardType="phone-pad"
                    value={addrFormPhone}
                    onChangeText={setAddrFormPhone}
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
                  <View style={styles.inputRow}>
                    <TextInput
                      style={[styles.sheetInput, { flex: 1 }]}
                      placeholder="PIN Code"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      keyboardType="numeric"
                      value={pincode}
                      onChangeText={setPincode}
                    />
                    <TextInput
                      style={[styles.sheetInput, { flex: 1 }]}
                      placeholder="City"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      value={city}
                      onChangeText={setCity}
                    />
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
                      colors={['#7c3aed', '#6d28d9']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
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
        onRequestClose={closeCardSheet}
      >
        <CikkaBlurBackdrop
          blurIntensity={Platform.OS === 'ios' ? 25 : 18}
          darkness="rgba(10, 8, 20, 0.45)"
          style={styles.sheetOverlay}
          onPress={closeCardSheet}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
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
            <TouchableOpacity onPress={closeCardSheet} style={styles.closeBtn}>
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
                  <View style={styles.cardItemIconWrap}>
                    <CikkaIcon name="CreditCard" size={20} color={isSelected ? '#8B5CF6' : '#94A3B8'} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.cardItemTitle}>{card.bankName} Credit Card</Text>
                    <Text style={styles.cardItemSub}>•••• {card.last} · {card.cardNetwork || 'VISA'}</Text>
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

      {/* ── BANK 3DS SECURE OTP MODAL ── */}
      <Modal
        visible={otpModalVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeOtpModal}
      >
        <CikkaBlurBackdrop
          blurIntensity={Platform.OS === 'ios' ? 30 : 20}
          darkness="rgba(5, 3, 10, 0.6)"
          style={styles.sheetOverlay}
          onPress={closeOtpModal}
        />
        <Animated.View
          style={[
            styles.otpModalContainer,
            {
              transform: [
                { translateY: Animated.add(otpSheetAnim, keyboardShiftAnim) },
              ],
            },
          ]}
        >
          <View style={styles.otpHeader}>
            <View style={styles.otpBankBadge}>
              <CikkaIcon name="ShieldCheck" size={16} color="#10B981" />
              <Text style={styles.otpBankTitle}>
                {transactionSession?.bank_name || 'Bank'} 3D Secure
              </Text>
            </View>
            <TouchableOpacity onPress={closeOtpModal} style={styles.closeBtn}>
              <CikkaIcon name="X" color="#fff" size={20} />
            </TouchableOpacity>
          </View>

          <Text style={styles.otpSubtitle}>
            Enter 6-digit authentication code sent to linked mobile ending with •••• {transactionSession?.phone_last4 || ''}
          </Text>

          <View style={styles.otpAmountPill}>
            <View>
              <Text style={styles.otpPayableNote}>Redemption Processing Amount</Text>
              <Text style={styles.otpAmountText}>₹{Number(transactionSession?.amount ?? grandTotalPayable).toFixed(2)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.otpPointsBurnText}>CI Points Burned</Text>
              <Text style={styles.otpPointsBurnVal}>-{ptsRequired.toLocaleString('en-IN')} pts</Text>
            </View>
          </View>

          {/* OTP Input Boxes */}
          <View style={styles.otpInputRow}>
            {otp.map((digit, i) => (
              <TextInput
                key={i}
                ref={(el) => { otpInputs.current[i] = el; }}
                style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
                value={digit}
                underlineColorAndroid="transparent"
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
                      setTimeout(() => {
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
                    setTimeout(() => {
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
                selectTextOnFocus
                autoFocus={i === 0}
              />
            ))}
          </View>

          {/* Resend timer */}
          <View style={styles.resendRow}>
            <Text style={styles.resendNote}>Didn't receive SMS?</Text>
            <TouchableOpacity disabled={resendTimer > 0} onPress={() => setResendTimer(30)}>
              <Text style={[styles.resendAction, resendTimer > 0 && styles.resendDisabled]}>
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Resend OTP'}
              </Text>
            </TouchableOpacity>
          </View>

          {infoMsg || errorMsg ? (
            <Text style={[styles.errorText, { marginVertical: 6, textAlign: 'center' }, infoMsg && !errorMsg ? { color: '#A78BFA' } : null]}>
              {infoMsg && !errorMsg ? infoMsg : errorMsg}
            </Text>
          ) : null}

          {/* Verify & Authorize Button */}
          <TouchableOpacity
            style={styles.verifyOtpBtn}
            onPress={() => handleVerifyBankOtp()}
            disabled={redeeming}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={['#7C3AED', '#4F46E5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.verifyOtpBtnGradient}
            >
              {redeeming ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Text style={styles.verifyOtpBtnText}>Authorize & Confirm Order</Text>
                  <CikkaIcon name="Lock" color="#fff" size={16} />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </Modal>

      {/* Razorpay Checkout for the platform fee (native SDK, WebView fallback, or web) */}
      <RazorpayModal
        visible={!!checkoutOrder}
        order={checkoutOrder}
        productName={`Rewards Platform Fee · ${item.title}`}
        description={`Rewards Order ${deliveryOption === 'express' ? '(with 2-Day Express)' : ''} Processing Fee (18% GST Incl.)`}
        userName={panName}
        userEmail={userEmail}
        userPhone={activeAddress?.phone || welcomePhone || ''}
        verifyEndpoint="/rewards/confirm-redemption"
        verifyPayloadExtra={{
          customer_name: activeAddress?.name || panName || 'Customer',
          customer_email: userEmail,
          customer_phone: activeAddress?.phone || welcomePhone || '',
          delivery_address: activeAddress?.fullAddr || '',
          pincode: currentPincode || '',
          city: activeAddress?.city || '',
          carrier_name: deliveryOption === 'express' ? '36-Hr Priority Air Express' : 'Standard Express Delivery',
          is_express: deliveryOption === 'express',
          delivery_option: deliveryOption,
        }}
        onClose={() => setCheckoutOrder(null)}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060309' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 120 },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.2,
    marginTop: 12,
    marginBottom: 10,
  },

  orderSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  productThumbBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  productInfoArea: { flex: 1 },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
    marginBottom: 4,
  },
  productTitleText: { fontSize: 17, fontWeight: '800', color: '#fff', marginBottom: 6 },
  ptsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ptsText: { fontSize: 15, fontWeight: '800', color: '#8B5CF6' },
  mrpText: { fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },

  fundingBadgeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  fundingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#8B5CF6',
    marginTop: 5,
  },
  fundingTitle: { fontSize: 13, fontWeight: '800', color: '#C4B5FD', marginBottom: 2 },
  fundingSub: { fontSize: 11.5, color: 'rgba(255,255,255,0.6)', lineHeight: 16 },

  pointsCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    marginBottom: 20,
    gap: 12,
  },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { fontSize: 13.5, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  breakdownPtsVal: { fontSize: 14.5, fontWeight: '800', color: '#8B5CF6' },
  breakdownVal: { fontSize: 14.5, fontWeight: '700', color: '#fff' },
  freeGreenVal: { fontSize: 14.5, fontWeight: '800', color: '#10B981' },

  dividerLine: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 4,
  },

  breakdownRowGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  payableLabel: { fontSize: 15, fontWeight: '800', color: '#fff' },
  payableSub: { fontSize: 10.5, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  payableVal: { fontSize: 18, fontWeight: '900', color: '#8B5CF6' },

  deliveryAddressCard: {
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 16,
  },
  addressHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  locationPinBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  addressTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: '#fff' },
  changeBtnText: { fontSize: 13, fontWeight: '700', color: '#8B5CF6' },
  addressText: { fontSize: 12.5, color: 'rgba(255,255,255,0.6)', marginTop: 4, lineHeight: 18 },
  addressPhoneText: { fontSize: 11.5, color: '#A78BFA', marginTop: 4, fontWeight: '600' },

  addAddressPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderWidth: 0,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    borderStyle: 'dashed',
    marginTop: 12,
  },
  addPromptIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressPromptTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#A78BFA',
  },
  addAddressPromptSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },

  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 16,
  },
  errorText: { color: '#F87171', fontSize: 13, textAlign: 'center', fontWeight: '600' },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#060309',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 34,
  },
  confirmBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  confirmBtnGradient: {
    height: 56,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
  },
  confirmBtnText: { fontSize: 15, fontWeight: '800', color: '#fff', includeFontPadding: false },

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
    backgroundColor: '#120B20',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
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
    padding: 14,
    borderRadius: 14,
  },
  addrItemActive: {
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  addrItemInactive: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#18102B',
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
    color: '#A78BFA',
    marginTop: 4,
    fontWeight: '600',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 0,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: 'transparent',
    backgroundColor: '#8B5CF6',
  },
  radioDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#fff',
  },
  addAddressToggleBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#27272a',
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
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    color: '#fff',
    backgroundColor: '#1B132E',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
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
    borderWidth: 0,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#18102B',
  },
  checkboxActive: {
    backgroundColor: '#8B5CF6',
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
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 6,
  },
  sheetSaveBtnGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSaveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
  },

  /* ── Error Banner ── */
  errorAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  errorAlertTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#EF4444',
    marginBottom: 2,
  },
  errorAlertSub: {
    fontSize: 11,
    color: '#FCA5A5',
    lineHeight: 15,
  },

  /* ── Delivery Speed Selection ── */
  deliverySpeedCol: {
    gap: 10,
    marginBottom: 16,
  },
  deliverySpeedRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  deliveryOptionCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: '#110D1B',
  },
  deliveryOptionActive: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  deliveryOptionInactive: {
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  optionRadioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionRadioOuterActive: {
    borderColor: '#8B5CF6',
  },
  optionRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8B5CF6',
  },
  optionContentArea: {
    flex: 1,
    justifyContent: 'center',
  },
  optionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionTitleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  optionSubtitle: {
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.55)',
    marginTop: 3,
  },
  freeBadgeWrap: {
    flexShrink: 0,
    marginLeft: 8,
  },
  optionFreeBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  priceBadgeWrap: {
    flexShrink: 0,
    marginLeft: 8,
  },
  optionPriceBadge: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#C4B5FD',
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
  },
  twoDayBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  twoDayBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
  },
  twoDayPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  twoDayPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#F59E0B',
    letterSpacing: 0.5,
  },

  /* ── Payment Method Saved Card ── */
  cardSelectCard: {
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 16,
  },
  cardSelectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardSelectTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  cardSelectSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
  },
  confirmBtnDisabled: {
    opacity: 0.7,
  },
  confirmBtnTextDisabled: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#CBD5E1',
    marginRight: 6,
  },

  /* ── Card Picker Modal Items ── */
  cardItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#140D24',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 10,
  },
  cardItemActive: {
    borderColor: 'transparent',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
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
    borderColor: 'transparent',
  },

  /* ── 3DS Bank OTP Modal ── */
  otpModalContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0F091D',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
  },
  otpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  otpBankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  otpBankTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#10B981',
  },
  otpSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.65)',
    lineHeight: 18,
    marginBottom: 16,
  },
  otpAmountPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#18102B',
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  otpPayableNote: {
    fontSize: 10.5,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
  },
  otpAmountText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
    marginTop: 2,
  },
  otpPointsBurnText: {
    fontSize: 10.5,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
  },
  otpPointsBurnVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#8B5CF6',
    marginTop: 2,
  },
  otpInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  otpBox: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 0,
    borderColor: 'transparent',
    backgroundColor: '#160E28',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  otpBoxFilled: {
    borderColor: 'transparent',
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginBottom: 22,
  },
  resendNote: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  resendAction: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A78BFA',
  },
  resendDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  verifyOtpBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  verifyOtpBtnGradient: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  verifyOtpBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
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
    backgroundColor: '#8B5CF6',
  },
});
