import { apiRequest, isApiError } from '@/api/client';
import { GPayLogo, PhonePeLogo, PaytmLogo, UpiAppLogo } from '../components/pay/UpiBrandLogos';
import { CikkaIcon } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { BankItem, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { RazorpayCustomBridge, RazorpayCustomBridgeHandle } from '@/components/RazorpayCustomModal';
import { RazorpayCheckoutResult, RazorpayModal } from '@/components/RazorpayModal';
import { RewardRevealView } from '@/components/rewards/RewardRevealView';
import { useAddress } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useCart } from '@/context/CartContext';
import { useNotifications } from '@/context/NotificationContext';
import { useWallet } from '@/context/WalletContext';
import { getCashbackForPrice, getCIPointsForPrice, isSpecialSellerBrand, isSpecialSellerProduct } from '@/data/mallCatalog';
import { useMallQuote } from '@/hooks/useMallQuote';
import { requestCardRefetch } from '@/services/cardRefetch.service';
import {
  buildQuoteItems,
  describeQuoteError,
  formatRupees,
  MallQuote,
  NOT_PURCHASABLE_MESSAGE,
  quoteFromError,
  QuoteRequest,
  resolveVariantId,
} from '@/services/mallPricing';
import {
  compactSnapshot,
  describePaymentError,
  MallOrderSnapshot,
  PAYMENT_CONFIRMING_MESSAGE,
  RazorpayOrderInfo,
  verifyPaymentWithRetry,
} from '@/services/razorpayCheckout';
import type { RazorpayMethodsResponse, UpiAppId } from '@/services/razorpayCustomCheckout';
import { clearCart as clearCartHelper } from '@/utils/cartHelper';
import { setGlobalLastPlacedOrder } from '@/utils/placedOrderState';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  Linking,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Line,
  Path,
  Polyline,
  Rect
} from 'react-native-svg';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');
const CASHBACK_NOTE_IMAGE = require('../../assets/images/cashback-note.png');

export interface MallCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// ── Official Authentic Bank Logos (High-Res Asset Maps + Pixel-Perfect Vectors) ──
const BANK_PNG_MAP: Record<string, any> = {
  hdfc: require('../../assets/images/banks/hdfc.png'),
  hdfc_pixel: require('../../assets/images/banks/hdfc_pixel.png'),
  icici: require('../../assets/images/banks/icici.png'),
  axis: require('../../assets/images/banks/axis.png'),
  sbi: require('../../assets/images/banks/sbi.png'),
  kotak: require('../../assets/images/banks/kotak.png'),
  indusind: require('../../assets/images/banks/indusind.png'),
  yes: require('../../assets/images/banks/yes.png'),
  idfc: require('../../assets/images/banks/idfc.png'),
  baroda: require('../../assets/images/banks/baroda.png'),
  federal: require('../../assets/images/banks/federal.png'),
  rbl: require('../../assets/images/banks/rbl.png'),
  canara: require('../../assets/images/banks/canara.png'),
  union: require('../../assets/images/banks/union.png'),
  pnb: require('../../assets/images/banks/pnb.png'),
  boi: require('../../assets/images/banks/boi.png'),
  hsbc: require('../../assets/images/banks/hsbc.png'),
  au: require('../../assets/images/banks/au.png'),
  sbm: require('../../assets/images/banks/sbm.png'),
  dbs: require('../../assets/images/banks/dbs.png'),
  indian: require('../../assets/images/banks/indian.png'),
  iob: require('../../assets/images/banks/iob.png'),
  csb_one: require('../../assets/images/banks/csb_one.png'),
  idbi: require('../../assets/images/banks/idbi.png'),
  bandhan: require('../../assets/images/banks/bandhan.png'),
};

export const BankLogo = ({ name, size = 36 }: { name: string; size?: number }) => {
  const n = (name || '').toLowerCase();

  let bankKey = '';
  if (n.includes('hdfc')) bankKey = 'hdfc';
  else if (n.includes('icici')) bankKey = 'icici';
  else if (n.includes('axis')) bankKey = 'axis';
  else if (n.includes('sbi') || n.includes('state bank')) bankKey = 'sbi';
  else if (n.includes('kotak')) bankKey = 'kotak';
  else if (n.includes('indus')) bankKey = 'indusind';
  else if (n.includes('yes')) bankKey = 'yes';
  else if (n.includes('idfc')) bankKey = 'idfc';
  else if (n.includes('baroda') || n.includes('bob')) bankKey = 'baroda';
  else if (n.includes('federal')) bankKey = 'federal';
  else if (n.includes('rbl')) bankKey = 'rbl';
  else if (n.includes('amex') || n.includes('american express')) bankKey = 'amex';
  else if (n.includes('canara')) bankKey = 'canara';
  else if (n.includes('union')) bankKey = 'union';
  else if (n.includes('pnb') || n.includes('punjab')) bankKey = 'pnb';
  else if (n.includes('boi') || n.includes('bank of india')) bankKey = 'boi';
  else if (n.includes('hsbc')) bankKey = 'hsbc';
  else if (n.includes('standard') || n.includes('scb')) bankKey = 'scb';
  else if (n.includes('au small') || n.includes('au bank')) bankKey = 'au';
  else if (n.includes('south indian') || n.includes('sib')) bankKey = 'sib';

  // 1. Primary: Authentic official high-res brand PNG logos
  if (bankKey && BANK_PNG_MAP[bankKey]) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22, overflow: 'hidden' }]}>
        <Image
          source={BANK_PNG_MAP[bankKey]}
          style={{ width: size, height: size, borderRadius: size * 0.22 }}
          resizeMode="contain"
        />
      </View>
    );
  }

  // 2. High-fidelity Vector Fallbacks
  // HDFC Bank (Iconic blue container, red square, white cross with blue center square)
  if (n.includes('hdfc')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#004c8f" />
          <Rect x="4" y="4" width="24" height="24" rx="3" fill="#ed232a" />
          <Rect x="13" y="4" width="6" height="24" fill="#ffffff" />
          <Rect x="4" y="13" width="24" height="6" fill="#ffffff" />
          <Rect x="11" y="11" width="10" height="10" fill="#004c8f" />
        </Svg>
      </View>
    );
  }

  // ICICI Bank (Iconic orange tile with navy i-swirl & white dot arc)
  if (n.includes('icici')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#F37021" />
          <Path d="M7 8h5.5l5.5 8-5.5 8H7l5.5-8L7 8z" fill="#002D62" />
          <Circle cx="23" cy="9" r="2.5" fill="#FFFFFF" />
          <Path d="M19 14.5c0 2.5 2 4.5 4.5 4.5V22c-4.1 0-7.5-3.4-7.5-7.5s3.4-7.5 7.5-7.5v3c-2.5 0-4.5 2-4.5 4.5z" fill="#FFFFFF" />
        </Svg>
      </View>
    );
  }

  // Axis Bank (Official burgundy tile with 3D faceted white pyramid)
  if (n.includes('axis')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#861F41" />
          <Path d="M16 6L6 25h6.5l3.5-6.5L19.5 25H26L16 6z" fill="#FFFFFF" />
          <Path d="M16 11.5L12 20h4l4-8.5h-4z" fill="#861F41" />
        </Svg>
      </View>
    );
  }

  // SBI Card / State Bank of India (Iconic royal sky blue tile with white keyhole)
  if (n.includes('sbi') || n.includes('state bank')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#0091df" />
          <Circle cx="16" cy="16" r="11" fill="#ffffff" />
          <Circle cx="16" cy="16" r="6.5" fill="#0091df" />
          <Rect x="14.5" y="16" width="3" height="9" fill="#ffffff" />
        </Svg>
      </View>
    );
  }

  // Kotak Mahindra Bank (Iconic vibrant red tile with white infinity curve)
  if (n.includes('kotak')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#e31837" />
          <Path
            d="M11 11c3 0 5 4 5 5s2 5 5 5 5-4 5-5-2-5-5-5-5 4-5 5-2 5-5 5-5-4-5-5 2-5 5-5z"
            fill="none"
            stroke="#ffffff"
            strokeWidth={3}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    );
  }

  // IndusInd Bank (Crimson tile with golden sun & bull emblem)
  if (n.includes('indus')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#6d1b19" />
          <Path d="M7 16c2-4 6-6 11-5l4-3 1 3-3 3c3 2 4 5 3 8l-4-1c0-3-2-5-5-5h-3l-2 3z" fill="#ffffff" />
          <Circle cx="22" cy="14" r="1.5" fill="#f8a51d" />
        </Svg>
      </View>
    );
  }

  // YES Bank (Royal blue tile with iconic red checkmark & white tick)
  if (n.includes('yes')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#003974" />
          <Path d="M8 12h5l3 7 3-7h5l-6 12h-4z" fill="#ffffff" />
          <Path d="M17 19l4 4 7-9" stroke="#e31837" strokeWidth={3} fill="none" strokeLinecap="round" />
        </Svg>
      </View>
    );
  }

  // IDFC FIRST Bank (Maroon tile with IDFC geometry)
  if (n.includes('idfc')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#80101f" />
          <Path d="M12 9h4v14h-4z" fill="#ffffff" />
          <Path d="M10 12l6-3v3z" fill="#ffffff" />
          <Circle cx="21" cy="13" r="2" fill="#e8a838" />
          <Path d="M19 18h4v5h-4z" fill="#ffffff" />
        </Svg>
      </View>
    );
  }

  // Bank of Baroda (Vermilion orange tile with white Baroda Sun)
  if (n.includes('baroda') || n.includes('bob')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#f26522" />
          <Circle cx="16" cy="16" r="10" fill="none" stroke="#ffffff" strokeWidth={2} />
          <Path d="M12 11h5a3 3 0 0 1 0 5 3 3 0 0 1 0 5h-5zm3 4h2a1 1 0 0 0 0-2h-2zm0 4h2a1 1 0 0 0 0-2h-2z" fill="#ffffff" />
        </Svg>
      </View>
    );
  }

  // Federal Bank (Navy tile with golden wing emblem)
  if (n.includes('federal')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#0a2540" />
          <Path d="M16 6l9 4v7c0 6-9 9-9 9s-9-3-9-9v-7z" fill="#0a2540" stroke="#f2a900" strokeWidth={2} />
          <Path d="M13 12h6v2h-4v2h3v2h-3v4h-2z" fill="#f2a900" />
        </Svg>
      </View>
    );
  }

  // RBL Bank (Navy tile with RBL crest)
  if (n.includes('rbl')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#002d62" />
          <Path d="M8 22V10h7a6 6 0 0 1 0 12zm4-4h3a2 2 0 0 0 0-4h-3z" fill="#ffffff" />
          <Path d="M17 16l6 6h-4l-5-5z" fill="#f37021" />
        </Svg>
      </View>
    );
  }

  // American Express
  if (n.includes('amex') || n.includes('american express')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#002663" />
          <Rect x="4" y="7" width="24" height="18" rx="2.5" stroke="#ffffff" strokeWidth={1.5} fill="none" />
          <Path d="M8 20L12 12l4 8M17 12h4v8h-4" stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      </View>
    );
  }

  // Other Bank
  if (n.includes('other')) {
    return (
      <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Rect width="32" height="32" rx="6" fill="#475569" />
          <Path d="M16 7L7 13H25L16 7Z" fill="#ffffff" />
          <Rect x="9" y="14" width="2.5" height="8" fill="#ffffff" />
          <Rect x="14.75" y="14" width="2.5" height="8" fill="#ffffff" />
          <Rect x="20.5" y="14" width="2.5" height="8" fill="#ffffff" />
          <Rect x="7" y="23" width="18" height="2" fill="#ffffff" />
        </Svg>
      </View>
    );
  }

  // Fallback: Luxury dark slate credit card emblem
  return (
    <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Rect width="32" height="32" rx="6" fill="#1e293b" />
        <Rect x="6" y="9" width="20" height="14" rx="2.5" fill="#334155" stroke="#64748b" strokeWidth="1" />
        <Rect x="9" y="13" width="6" height="6" rx="1.5" fill="#f59e0b" />
      </Svg>
    </View>
  );
};

// ── Card Network Mini Badge (Visa, Mastercard, RuPay, Amex) ──
const NetworkBadge = ({ network }: { network?: string }) => {
  const net = (network || 'visa').toLowerCase();
  if (net === 'mastercard') {
    return (
      <View style={styles.networkBadgeWrap}>
        <Svg width={22} height={14} viewBox="0 0 28 16">
          <Circle cx="9" cy="8" r="7" fill="#eb001b" opacity={0.95} />
          <Circle cx="19" cy="8" r="7" fill="#f79e1b" opacity={0.9} />
        </Svg>
      </View>
    );
  }
  if (net === 'visa') {
    return (
      <View style={[styles.networkBadgeWrap, { backgroundColor: '#1e1b4b', paddingHorizontal: 5, paddingVertical: 1.5 }]}>
        <Text style={styles.visaBadgeText}>
          VISA
        </Text>
      </View>
    );
  }
  if (net === 'rupay') {
    return (
      <View style={[styles.networkBadgeWrap, { backgroundColor: '#064e3b', paddingHorizontal: 4, paddingVertical: 1.5 }]}>
        <Text style={styles.rupayBadgeText}>
          RuPay
        </Text>
      </View>
    );
  }
  if (net === 'amex') {
    return (
      <View style={[styles.networkBadgeWrap, { backgroundColor: '#002663', paddingHorizontal: 4, paddingVertical: 1.5 }]}>
        <Text style={styles.amexBadgeText}>
          AMEX
        </Text>
      </View>
    );
  }
  return null;
};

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
  /** Our saved-card id (UserSavedCard) */
  id: string;
  /** Razorpay token id (token_*) */
  razorpayTokenId?: string;
  name: string;
  bankName: string;
  last: string;
  cardNetwork: string;
  dueText?: string;
  cardHolderName?: string;
  expiryMonth?: string;
  expiryYear?: string;
}

/** Friendly message for a failed exchange/return request (401, 403, 409 from /returns/*). */
const describeReturnError = (err: unknown): string => {
  if (isApiError(err)) {
    if (err.status === 401) return 'Please sign in to exchange or return this order.';
    if (err.status === 403) return 'This order belongs to another account, so it cannot be exchanged here.';
    if (err.status === 409) return err.message || 'A return or exchange already exists for this order.';
    if (err.status === 404) return 'We could not find the original order for this exchange.';
    if (err.status === 402 || err.code === 'PAYMENT_REQUIRED') {
      return 'This exchange needs a payment for the price difference. Please review the amount due and pay to continue.';
    }
    return err.message || 'Could not process the exchange. Please try again.';
  }
  return (err as any)?.message || 'Could not process the exchange. Please try again.';
};

/** Friendly message for a failed /cards/* request. */
const describeCardError = (err: unknown, fallback: string): string => {
  if (isApiError(err)) {
    if (err.status === 401) return 'Please sign in to save and use cards.';
    if (err.status === 403) return 'This card belongs to another account.';
    return err.message || fallback;
  }
  return (err as any)?.message || fallback;
};

export default function MallCheckoutScreen({ onNavigate, onBack, data }: MallCheckoutScreenProps) {
  const insets = useSafeAreaInsets();
  const [paying, setPaying] = useState(false);
  const [loadingCards, setLoadingCards] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  // Non-error status line, e.g. "Confirming your payment…" while the backend places the order
  const [infoMsg, setInfoMsg] = useState('');

  // Razorpay Checkout (native SDK / WebView / web) for the order the backend created
  const [checkoutOrder, setCheckoutOrder] = useState<RazorpayOrderInfo | null>(null);
  const [checkoutCardLabel, setCheckoutCardLabel] = useState('');
  // Total of the Razorpay order being paid (rupees, from the server quote)
  const [checkoutTotal, setCheckoutTotal] = useState<number | null>(null);
  // Set after 409 PRICE_CHANGED: the buyer must confirm the new total before paying again
  const [priceChangedTotal, setPriceChangedTotal] = useState<number | null>(null);

  const fullCardNumbersRef = useRef<Record<string, string>>({});

  // Rewards Reveal Staggered Entrance & Float Animations
  const rewardLeftAnim = useState(() => new Animated.Value(0))[0];
  const rewardRightAnim = useState(() => new Animated.Value(0))[0];
  const rewardCardAnim = useState(() => new Animated.Value(0))[0];
  const rewardBtnAnim = useState(() => new Animated.Value(0))[0];
  const rewardFloatAnim = useState(() => new Animated.Value(0))[0];

  // Pre-OTP Card Details Confirmation Modal State
  const [cardVerifyModalVisible, setCardVerifyModalVisible] = useState(false);
  const cardVerifySheetAnim = useState(() => new Animated.Value(SCREEN_HEIGHT))[0];
  const [verifyCardNumber, setVerifyCardNumber] = useState('');
  const [cardPrefixWidth, setCardPrefixWidth] = useState(0);
  const [verifyCardExpiry, setVerifyCardExpiry] = useState('');
  const [verifyCardCvv, setVerifyCardCvv] = useState('');
  const [verifyCardConsent, setVerifyCardConsent] = useState(false);
  const [verifyCardError, setVerifyCardError] = useState('');

  // Pre-order-placed Rewards Earned Screen State (Mall Checkout only)
  const [rewardRevealData, setRewardRevealData] = useState<{
    payload: any;
    cashbackAmount: number;
    ciPoints: number;
  } | null>(null);

  useEffect(() => {
    if (!rewardRevealData) return;
    rewardLeftAnim.setValue(0);
    rewardRightAnim.setValue(0);
    rewardCardAnim.setValue(0);
    rewardBtnAnim.setValue(0);
    rewardFloatAnim.setValue(0);

    Animated.stagger(95, [
      Animated.spring(rewardLeftAnim, {
        toValue: 1,
        damping: 14,
        stiffness: 150,
        mass: 0.85,
        useNativeDriver: true,
      }),
      Animated.spring(rewardRightAnim, {
        toValue: 1,
        damping: 14,
        stiffness: 150,
        mass: 0.85,
        useNativeDriver: true,
      }),
      Animated.timing(rewardCardAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }),
      Animated.timing(rewardBtnAnim, {
        toValue: 1,
        duration: 360,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }),
    ]).start();

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(rewardFloatAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(rewardFloatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [rewardRevealData]);

  // Bank 3D Secure OTP Modal State
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const otpSheetAnim = useState(() => new Animated.Value(SCREEN_HEIGHT))[0];

  // Slider State (Brex-Style "Slide to Pay")
  const [sliderTrackWidth, setSliderTrackWidth] = useState(
    Math.max(280, SCREEN_WIDTH - 40)
  );
  const slideX = useState(() => new Animated.Value(0))[0];

  // 6-digit OTP state with default auto-fill "482910" for instantaneous testing
  const [otp, setOtp] = useState(['4', '8', '2', '9', '1', '0']);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const [resendTimer, setResendTimer] = useState(24);

  // Razorpay Custom Checkout (razorpay.js) state for native Mall UI
  const customBridgeRef = useRef<RazorpayCustomBridgeHandle>(null);
  const [rzpKeyId, setRzpKeyId] = useState<string>(process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '');
  const [rzpMethods, setRzpMethods] = useState<RazorpayMethodsResponse | null>(null);

  useEffect(() => {
    if (rzpKeyId) return;
    let mounted = true;
    apiRequest<{ success?: boolean; key_id?: string; data?: { keyId?: string } }>('/payment/config')
      .then((res) => {
        const key = res?.key_id || res?.data?.keyId;
        if (mounted && key) {
          setRzpKeyId(key);
        }
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, [rzpKeyId]);
  const [paymentMode, setPaymentMode] = useState<'saved_card' | 'upi' | 'netbanking' | 'wallet'>('saved_card');
  const [customSaveCard, setCustomSaveCard] = useState(false);
  const [installedUpiApps, setInstalledUpiApps] = useState<UpiAppId[]>([]);
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId | null>(null);
  const [customUpiVpa, setCustomUpiVpa] = useState('');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    const candidates: Array<{ id: UpiAppId; scheme: string }> = [
      { id: 'gpay', scheme: 'tez://upi/pay' },
      { id: 'phonepe', scheme: 'phonepe://pay' },
      { id: 'paytm', scheme: 'paytmmp://pay' },
      { id: 'bhim', scheme: 'bhim://upi/pay' },
    ];
    Promise.all(
      candidates.map(async (c) => {
        try {
          const ok = await Linking.canOpenURL(c.scheme);
          return ok ? c.id : null;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (!active) return;
      const available = results.filter((id): id is UpiAppId => Boolean(id));
      setInstalledUpiApps(available);
      setSelectedUpiApp((prev) => (prev && available.includes(prev) ? prev : (available[0] || null)));
    });
    return () => {
      active = false;
    };
  }, []);
  const [customBankCode, setCustomBankCode] = useState('HDFC');
  const [customWalletCode, setCustomWalletCode] = useState('payzapp');

  // Active 3DS transaction session returned by /api/payment/pay-with-card
  const [transactionSession, setTransactionSession] = useState<{
    order_id: string;
    payment_id: string;
    bank_name: string;
    card_network: string;
    card_last4: string;
    phone_last4: string;
    amount: number;
  } | null>(null);

  // Selected delivery speed: 'standard' (FREE) vs 'express' (+₹50)
  const [deliveryOption, setDeliveryOption] = useState<'standard' | 'express'>(
    data?.deliveryOption === 'express' || data?.deliveryMode === 'express' ? 'express' : 'standard'
  );

  const { cartItems: contextCartItems, clearCart: clearCartContext } = useCart();

  // Dynamic authenticated user profile (NSDL PAN verified name & Welcome screen phone)
  const { user } = useAuth();
  const { wallet, refreshWallet } = useWallet();
  const { refreshNotifications, addNotification } = useNotifications();
  const { cards: walletCards, addCard: addCardToWallet, recordCardPurchase } = useCards();
  const panName = user?.name || '';
  const welcomePhone = user?.phone || '';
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
  const addressSheetAnim = useState(() => new Animated.Value(SCREEN_HEIGHT))[0];
  const [addrSheetKbHeight, setAddrSheetKbHeight] = useState(0);

  // New address form fields (prefilled with genuine PAN verified name & phone)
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

  // ── SAVED CARDS (Synced directly with Cikka Pay CardContext, enriched with Razorpay tokens) ──
  const [backendCards, setBackendCards] = useState<CardItem[]>([]);
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(-1);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [cardsNotice, setCardsNotice] = useState('');

  const [oneTimeCard, setOneTimeCard] = useState<CardItem | null>(null);

  const cardsList: CardItem[] = React.useMemo(() => {
    const mapped = (walletCards || []).map((wc) => {
      const cleanLast4 = (wc.last4 || '').replace(/\D/g, '').slice(-4);
      const matchedBackend = backendCards.find((bc) => {
        const bcLast4 = (bc.last || '').replace(/\D/g, '').slice(-4);
        return bcLast4 && bcLast4 === cleanLast4;
      });
      const expiryParts = (wc.expiry || '').split('/');
      return {
        id: matchedBackend?.id || wc.id,
        razorpayTokenId: matchedBackend?.razorpayTokenId,
        name: wc.bankName || wc.name || 'Card',
        bankName: wc.bankName || wc.name || 'Card',
        last: cleanLast4,
        cardNetwork: (wc.network || matchedBackend?.cardNetwork || 'VISA').toUpperCase(),
        dueText: matchedBackend?.dueText || 'Credit card',
        cardHolderName: wc.cardholder || matchedBackend?.cardHolderName,
        expiryMonth: expiryParts[0] || matchedBackend?.expiryMonth,
        expiryYear: expiryParts[1] || matchedBackend?.expiryYear,
      };
    });
    const walletLast4Set = new Set(mapped.map((m) => m.last).filter(Boolean));
    const extraBackend = backendCards.filter(
      (bc) => bc.last && !walletLast4Set.has(bc.last) && bc.razorpayTokenId && !/^token_(hq|hdfc|icici|axis)_/.test(bc.razorpayTokenId)
    );
    const combined = [...mapped, ...extraBackend];
    return oneTimeCard ? [oneTimeCard, ...combined] : combined;
  }, [walletCards, backendCards, oneTimeCard]);

  useEffect(() => {
    setSelectedCardIdx((prev) => {
      if (cardsList.length === 0) return -1;
      if (prev >= 0 && prev < cardsList.length) return prev;
      return -1;
    });
  }, [cardsList.length]);

  // Add Card bottom sheet state & input refs
  const [cardSheetVisible, setCardSheetVisible] = useState(false);
  const [addCardBank, setAddCardBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [addCardLast4, setAddCardLast4] = useState('');
  const [addCardExpiry, setAddCardExpiry] = useState('');
  const [addCardCvv, setAddCardCvv] = useState('');
  const [addCardHolderName, setAddCardHolderName] = useState('');
  const [addCardSaving, setAddCardSaving] = useState(false);
  const [addCardError, setAddCardError] = useState('');
  const cardExpiryRef = useRef<TextInput>(null);
  const cardCvvRef = useRef<TextInput>(null);
  const cardHolderRef = useRef<TextInput>(null);
  const pendingCardDetailsRef = useRef<
    Record<string, { number: string; expiry_month: string; expiry_year: string; cvv: string; name: string; saveCard: boolean }>
  >({});
  const cardSheetAnim = useState(() => new Animated.Value(SCREEN_HEIGHT))[0];
  const keyboardShiftAnim = useState(() => new Animated.Value(0))[0];

  // Delivery address input refs
  const addrPhoneRef = useRef<TextInput>(null);
  const addrFlatRef = useRef<TextInput>(null);
  const addrStreetRef = useRef<TextInput>(null);
  const addrLandmarkRef = useRef<TextInput>(null);
  const addrPincodeRef = useRef<TextInput>(null);
  const addrCityRef = useRef<TextInput>(null);

  // Cart lines with the backend product id (and variant id) the server prices.
  // Prices on these lines are only used for thumbnails/labels; amounts come from the quote.
  const itemsList = React.useMemo(() => {
    const parse = (raw: any): any[] => {
      if (Array.isArray(raw)) return raw;
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    };
    const parseObj = (raw: any): any => {
      if (raw && typeof raw === 'object') return raw;
      if (typeof raw === 'string') {
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
      return null;
    };
    if (!data) return [];

    // CartScreen: CartContext items { product, qty, size, color, variantId }
    const parsedCart = parse(data?.cartItems);
    const cartItems = parsedCart.length > 0 ? parsedCart : (contextCartItems || []);
    if (cartItems.length > 0) {
      return cartItems.map((ci: any) => {
        const product = ci.product || {};
        return {
          id: product.id || ci.productId,
          productId: product.id || ci.productId,
          variantId: ci.variantId || resolveVariantId(product, ci.size, ci.color),
          name: product.title || product.name || ci.name,
          title: product.title || product.name || ci.name,
          qty: ci.qty || 1,
          image: product.image || (Array.isArray(product.images) ? product.images[0] : '') || ci.image,
          brand: product.brand || ci.brand || '',
          price: product.price || ci.price || 0,
          size: ci.size || '',
          color: ci.color || '',
          variant: ci.size ? `${ci.color ? `${ci.color} • ` : ''}Size ${ci.size}` : (ci.variant || ''),
        };
      });
    }

    // Product screen (exchange): items [{ id, name, qty, selectedSize, selectedColor }] + product
    const product = parseObj(data.product);
    const items = parse(data.items);
    if (items.length > 0) {
      return items.map((it: any) => {
        const productId = it.productId || it.id;
        const source = product && product.id === productId ? product : it.product || null;
        return {
          id: productId,
          productId,
          variantId: it.variantId || resolveVariantId(source, it.selectedSize || it.size, it.selectedColor || it.color),
          name: it.name || it.title || source?.title || source?.name,
          title: it.name || it.title || source?.title || source?.name,
          qty: it.qty || 1,
          image: it.image || source?.image || (Array.isArray(source?.images) ? source.images[0] : ''),
          brand: source?.brand || it.brand || '',
          price: source?.price || it.price || 0,
          size: it.selectedSize || it.size || '',
          color: it.selectedColor || it.color || '',
          variant: (it.selectedSize || it.size) ? `${(it.selectedColor || it.color) ? `${it.selectedColor || it.color} • ` : ''}Size ${it.selectedSize || it.size}` : (it.variant || ''),
        };
      });
    }
    if (product?.id) {
      return [{
        id: product.id,
        productId: product.id,
        name: product.title || product.name,
        title: product.title || product.name,
        qty: 1,
        image: product.image || (Array.isArray(product.images) ? product.images[0] : ''),
        brand: product.brand || '',
        price: product.price || 0,
        variant: 'Standard',
      }];
    }
    return [];
  }, [data]);

  const isOrderSpecial = React.useMemo(() => {
    if (data?.isSpecial === true || data?.isSpecial === 'true') return true;
    const prod = typeof data?.product === 'string' ? JSON.parse(data.product || '{}') : data?.product;
    if (isSpecialSellerProduct(prod)) return true;
    if (Array.isArray(itemsList)) {
      for (const it of itemsList) {
        const itemAny = it as any;
        if (isSpecialSellerProduct(itemAny) || isSpecialSellerProduct(itemAny?.product)) return true;
        if (isSpecialSellerBrand(itemAny?.brand || itemAny?.product?.brand)) return true;
        const n = String(itemAny?.name || itemAny?.title || '').toLowerCase();
        if (n.includes('aeraa') || n.includes('zara')) return true;
      }
    }
    return false;
  }, [data?.isSpecial, data?.product, itemsList]);

  // Exchange Flow Context
  const exchangeContext = React.useMemo(() => {
    if (!data?.exchangeContext) return null;
    try {
      return typeof data.exchangeContext === 'string'
        ? JSON.parse(data.exchangeContext)
        : data.exchangeContext;
    } catch {
      return null;
    }
  }, [data?.exchangeContext]);

  const exchangeRef = React.useMemo(() => {
    if (!exchangeContext) return null;
    if (exchangeContext.originalOrderNumber) return { orderNumber: String(exchangeContext.originalOrderNumber) };
    if (exchangeContext.originalOrderId) return { orderId: String(exchangeContext.originalOrderId) };
    return null;
  }, [exchangeContext]);

  // Cashback is chosen on the cart screen (router params arrive as strings)
  const realCashbackBalance = Math.max(0, wallet?.cashRupees ?? 0);
  const useCashback = !exchangeContext && (data?.applyCashback === true || data?.applyCashback === 'true') && realCashbackBalance > 0;

  // ── SERVER PRICING (POST /mall/quote) ──
  const { items: quoteItems, blocked: blockedItems } = React.useMemo(() => buildQuoteItems(itemsList), [itemsList]);
  const quoteRequest = React.useMemo<QuoteRequest | null>(() => {
    if (blockedItems.length > 0 || quoteItems.length === 0) return null;
    if (exchangeContext && !exchangeRef) return null;
    return {
      items: quoteItems,
      deliveryOption,
      useCashback,
      availableCashback: realCashbackBalance,
      ...(exchangeRef ? { exchange: exchangeRef } : {}),
    };
  }, [quoteItems, blockedItems.length, deliveryOption, useCashback, realCashbackBalance, exchangeContext, exchangeRef]);

  const initialQuote = React.useMemo<MallQuote | null>(() => {
    try {
      const q = typeof data?.quote === 'string' ? JSON.parse(data.quote) : data?.quote;
      return q && typeof q.total_paise === 'number' ? q : null;
    } catch {
      return null;
    }
  }, [data?.quote]);

  const {
    quote,
    loading: quoteLoading,
    stale: quoteStale,
    error: quoteError,
    refresh: refreshQuote,
    acceptQuote,
  } = useMallQuote(quoteRequest, { initialQuote });

  // ── EXCHANGE ELIGIBILITY (GET /returns/exchange/eligibility) before any payment ──
  const [eligibility, setEligibility] = useState<{
    eligible: boolean;
    reasons: { code: string; message: string }[];
    credit: number;
    new_price: number;
    amount_due: number;
    refund_due: number;
    requires_payment: boolean;
  } | null>(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [eligibilityError, setEligibilityError] = useState('');

  const exchangeNewItem = quoteItems[0];
  const checkExchangeEligibility = React.useCallback(async () => {
    if (!exchangeRef || !exchangeNewItem) return null;
    setEligibilityLoading(true);
    setEligibilityError('');
    try {
      const params = new URLSearchParams();
      if (exchangeRef.orderNumber) params.set('orderNumber', exchangeRef.orderNumber);
      if (exchangeRef.orderId) params.set('orderId', exchangeRef.orderId);
      params.set('newProductId', exchangeNewItem.productId);
      if (exchangeNewItem.variantId) params.set('newVariantId', exchangeNewItem.variantId);
      const res = await apiRequest<any>(`/returns/exchange/eligibility?${params.toString()}`);
      const next = {
        eligible: Boolean(res?.eligible),
        reasons: Array.isArray(res?.reasons) ? res.reasons : [],
        credit: Number(res?.credit) || 0,
        new_price: Number(res?.new_price) || 0,
        amount_due: Number(res?.amount_due) || 0,
        refund_due: Number(res?.refund_due) || 0,
        requires_payment: Boolean(res?.requires_payment),
      };
      setEligibility(next);
      return next;
    } catch (err) {
      setEligibility(null);
      setEligibilityError(describeReturnError(err));
      return null;
    } finally {
      setEligibilityLoading(false);
    }
    // Primitive deps: router params may be a new object on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exchangeRef, exchangeNewItem?.productId, exchangeNewItem?.variantId]);

  useEffect(() => {
    if (exchangeContext) checkExchangeEligibility();
  }, [exchangeContext, checkExchangeEligibility]);

  const exchangeBlocked = !!exchangeContext && (!exchangeRef || !!eligibilityError || (eligibility !== null && !eligibility.eligible));

  // What the buyer pays: exactly the server's total (never computed here)
  const finalTotal = quote ? quote.total : 0;
  const refundDue = exchangeContext ? (eligibility?.refund_due ?? quote?.exchange?.refund_due ?? 0) : 0;
  const quoteReady = !!quote && !quoteStale && blockedItems.length === 0;
  const pricingMessage =
    blockedItems.length > 0
      ? NOT_PURCHASABLE_MESSAGE
      : exchangeContext && !exchangeRef
        ? 'We could not find the original order for this exchange.'
        : quoteError || '';

  // Active selected address (genuine user address or null if none saved)
  const activeAddress: AddressItem | null =
    addressesList.length > 0
      ? addressesList[selectedAddressIdx] || addressesList[0]
      : null;

  const currentPincode = activeAddress?.pincode || '';

  // ── 1. Dynamic User Addresses are driven directly by AddressContext (connected with Profile Saved Addresses) ──

  // ── 2. Fetch Razorpay customer tokens (only to enrich Cikka Pay wallet cards) ──
  const fetchSavedCards = React.useCallback(async () => {
    try {
      const res = await apiRequest<{
        success: boolean;
        key_id?: string | null;
        customer_id?: string | null;
        cards?: any[];
      }>(welcomePhone ? `/cards/saved?phone=${encodeURIComponent(welcomePhone)}` : '/cards/saved');
      if (res?.key_id) setRzpKeyId(res.key_id);
      setCustomerId(res?.customer_id || null);
      const mapped: CardItem[] = (res?.cards || [])
        .filter((c: any) => c && c.id && (!c.status || String(c.status).toUpperCase() === 'ACTIVE'))
        .map((c: any) => ({
          id: c.id,
          razorpayTokenId: c.tokenId || c.razorpayTokenId,
          name: `${c.bankName || 'Card'}`,
          bankName: c.bankName || 'Card',
          last: c.last4 || '',
          cardNetwork: (c.cardNetwork || '').toUpperCase(),
          dueText: c.cardType
            ? `${String(c.cardType).charAt(0).toUpperCase()}${String(c.cardType).slice(1)} card`
            : 'Credit card',
          cardHolderName: c.cardholderName,
          expiryMonth: c.expiryMonth,
          expiryYear: c.expiryYear,
        }));
      setBackendCards(mapped);
      setCardsNotice('');
    } catch (err: any) {
      // 401 when signed out or network unavailable: keep using Cikka Pay wallet cards.
      setBackendCards([]);
      console.warn(`[Cards Fetch Notice] ${describeCardError(err, err?.message || 'Could not load cards')}`);
    } finally {
      setLoadingCards(false);
    }
  }, [welcomePhone]);

  useEffect(() => {
    fetchSavedCards();
  }, [fetchSavedCards]);

  /** Tokenize & save a new card from Checkout via POST /cards/save and select it. */
  const handleSaveNewCard = async () => {
    if (addCardSaving) return;
    const cleanDigits = addCardLast4.replace(/\D/g, '');
    if (cleanDigits.length !== 16) {
      setAddCardError('Please enter all 16 digits of your card number.');
      return;
    }
    const cleanLast4 = cleanDigits.slice(-4);

    const expiryMatch = addCardExpiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) {
      setAddCardError('Please enter a valid expiry date (MM/YY).');
      return;
    }
    const expMonthNum = Number(expiryMatch[1]);
    const expYearNum = 2000 + Number(expiryMatch[2]);
    const now = new Date();
    if (
      expMonthNum < 1 ||
      expMonthNum > 12 ||
      expYearNum < now.getFullYear() ||
      (expYearNum === now.getFullYear() && expMonthNum < now.getMonth() + 1)
    ) {
      setAddCardError('Please enter an unexpired MM/YY date.');
      return;
    }

    const cleanCvv = addCardCvv.replace(/\D/g, '');
    if (cleanCvv.length < 3 || cleanCvv.length > 4) {
      setAddCardError('Please enter a valid 3 or 4 digit CVV.');
      return;
    }

    const cleanHolder = (addCardHolderName || panName || '').trim().toUpperCase();
    if (cleanHolder.length < 2) {
      setAddCardError('Please enter the cardholder name.');
      return;
    }

    setAddCardError('');
    setAddCardSaving(true);
    try {
      let createdCard: CardItem;
      if (customSaveCard) {
        const res = await apiRequest<{
          success: boolean;
          card?: {
            id: string;
            tokenId?: string;
            razorpayTokenId?: string;
            bankName?: string;
            cardNetwork?: string;
            cardType?: string;
            last4?: string;
          };
        }>('/cards/save', {
          method: 'POST',
          body: JSON.stringify({
            bankName: addCardBank.name,
            cardNetwork: addCardBank.network,
            cardType: 'credit',
            last4: cleanLast4,
            cardholderName: cleanHolder,
            expiryMonth: expiryMatch[1],
            expiryYear: expiryMatch[2],
            ...(welcomePhone ? { phone: welcomePhone } : {}),
            isDefault: cardsList.length === 0,
          }),
        });

        if (!res?.success || !res.card?.id) {
          throw new Error('Could not save card. Please try again.');
        }

        createdCard = {
          id: res.card.id,
          razorpayTokenId: res.card.tokenId || res.card.razorpayTokenId,
          name: res.card.bankName || addCardBank.name,
          bankName: res.card.bankName || addCardBank.name,
          last: res.card.last4 || cleanLast4,
          cardNetwork: (res.card.cardNetwork || addCardBank.network).toUpperCase(),
          dueText: res.card.cardType
            ? `${String(res.card.cardType).charAt(0).toUpperCase()}${String(res.card.cardType).slice(1)} card`
            : 'Credit card',
          cardHolderName: cleanHolder,
          expiryMonth: expiryMatch[1],
          expiryYear: expiryMatch[2],
        };

        await addCardToWallet({
          name: `${createdCard.bankName} Credit Card`,
          bankName: createdCard.bankName,
          last4: createdCard.last,
          expiry: `${expiryMatch[1]}/${expiryMatch[2]}`,
          cardholder: cleanHolder,
          network: (addCardBank.network.toLowerCase() as any) || 'visa',
          gradient: [addCardBank.bgGradient[0], addCardBank.bgGradient[2]],
          color: addCardBank.bgGradient[1],
        }).catch(() => { });
        setOneTimeCard(null);
        setBackendCards((prev) => [createdCard, ...prev.filter((c) => c.id !== createdCard.id)]);
        setSelectedCardIdx(walletCards.length);
      } else {
        createdCard = {
          id: `temp_${Date.now()}`,
          name: addCardBank.name,
          bankName: addCardBank.name,
          last: cleanLast4,
          cardNetwork: addCardBank.network.toUpperCase(),
          dueText: 'One-time card',
          cardHolderName: cleanHolder,
          expiryMonth: expiryMatch[1],
          expiryYear: expiryMatch[2],
        };
        setOneTimeCard(createdCard);
        setSelectedCardIdx(0);
      }

      setCardsNotice('');
      setPaymentMode('saved_card');
      fullCardNumbersRef.current[createdCard.id] = formatCardNumberInput(cleanDigits);
      pendingCardDetailsRef.current[createdCard.id] = {
        number: cleanDigits,
        expiry_month: expiryMatch[1],
        expiry_year: expiryMatch[2],
        cvv: cleanCvv,
        name: cleanHolder,
        saveCard: customSaveCard,
      };

      setAddCardLast4('');
      setAddCardExpiry('');
      setAddCardCvv('');
      closeCardSheet();
    } catch (err) {
      setAddCardError(describeCardError(err, 'Could not save card. Please try again.'));
    } finally {
      setAddCardSaving(false);
    }
  };

  // OTP Countdown timer
  useEffect(() => {
    if (otpModalVisible && resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((t) => (t > 0 ? t - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [otpModalVisible, resendTimer]);

  // Allow the full content of bottom sheets to show completely in one view without scrolling
  const maxModalContentHeight = Math.min(SCREEN_HEIGHT * 0.85, 720);

  // Smooth native-driven keyboard avoidance for bottom sheets (instant & zero fluctuation)
  useEffect(() => {
    let hideTimer: any = null;
    const onKeyboardShow = (e: any) => {
      clearTimeout(hideTimer);
      const kh = e?.endCoordinates?.height || 280;
      setAddrSheetKbHeight(kh);
      if (kh <= 0) return;
      const bottomInset = Platform.OS === 'ios' ? 24 : 0;
      const targetShift = -Math.max(0, kh + (Platform.OS === 'android' ? 14 : 0) - bottomInset);

      keyboardShiftAnim.stopAnimation();
      if (Platform.OS === 'android') {
        // Instantly move upwards with zero lag on Android
        keyboardShiftAnim.setValue(targetShift);
      } else {
        Animated.timing(keyboardShiftAnim, {
          toValue: targetShift,
          duration: e?.duration || 250,
          useNativeDriver: true,
          easing: Easing.bezier(0.33, 1, 0.68, 1),
        }).start();
      }
    };

    const onKeyboardHide = (e: any) => {
      setAddrSheetKbHeight(0);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        keyboardShiftAnim.stopAnimation();
        Animated.timing(keyboardShiftAnim, {
          toValue: 0,
          duration: Platform.OS === 'ios' ? (e?.duration || 250) : 100,
          useNativeDriver: true,
          easing: Platform.OS === 'ios' ? Easing.bezier(0.33, 1, 0.68, 1) : Easing.out(Easing.quad),
        }).start();
      }, 70);
    };

    const showSubWill = Keyboard.addListener('keyboardWillShow', onKeyboardShow);
    const showSubDid = Keyboard.addListener('keyboardDidShow', onKeyboardShow);
    const hideSubWill = Keyboard.addListener('keyboardWillHide', onKeyboardHide);
    const hideSubDid = Keyboard.addListener('keyboardDidHide', onKeyboardHide);

    return () => {
      clearTimeout(hideTimer);
      showSubWill.remove();
      showSubDid.remove();
      hideSubWill.remove();
      hideSubDid.remove();
    };
  }, []);

  // Android hardware back button / navigation gesture handling
  useEffect(() => {
    const handleHardwareBack = () => {
      if (rewardRevealData) {
        setRewardRevealData(null);
        onNavigate?.('mall-order-placed', rewardRevealData.payload);
        return true;
      }
      if (cardSheetVisible) {
        closeCardSheet();
        return true;
      }
      if (addressSheetVisible) {
        closeAddressSheet();
        return true;
      }
      if (cardVerifyModalVisible) {
        closeCardVerifyModal();
        return true;
      }
      if (otpModalVisible) {
        closeOtpModal();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [rewardRevealData, cardSheetVisible, addressSheetVisible, cardVerifyModalVisible, otpModalVisible]);

  // Header back navigation handler
  const handleHeaderBack = () => {
    Keyboard.dismiss();
    if (cardSheetVisible) {
      closeCardSheet();
      return;
    }
    if (addressSheetVisible) {
      closeAddressSheet();
      return;
    }
    if (cardVerifyModalVisible) {
      closeCardVerifyModal();
      return;
    }
    if (otpModalVisible) {
      closeOtpModal();
      return;
    }
    if (onBack) {
      onBack();
    }
  };

  // Address Sheet Animation Controls
  const openAddressSheet = () => {
    Keyboard.dismiss();
    keyboardShiftAnim.stopAnimation();
    keyboardShiftAnim.setValue(0);
    addressSheetAnim.setValue(SCREEN_HEIGHT);
    if (addressesList.length === 0) {
      setShowNewAddressForm(true);
    } else {
      setShowNewAddressForm(false);
    }
    setAddressSheetVisible(true);
    requestAnimationFrame(() => {
      Animated.spring(addressSheetAnim, {
        toValue: 0,
        damping: 26,
        mass: 0.8,
        stiffness: 260,
        useNativeDriver: true,
      }).start();
    });
  };

  const closeAddressSheet = () => {
    Keyboard.dismiss();
    addressSheetAnim.stopAnimation();
    keyboardShiftAnim.stopAnimation();
    Animated.parallel([
      Animated.timing(addressSheetAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
    ]).start(() => {
      setAddressSheetVisible(false);
      setShowNewAddressForm(false);
      addressSheetAnim.setValue(SCREEN_HEIGHT);
      keyboardShiftAnim.setValue(0);
    });
  };

  // Add / Save Address to Backend & Unified AddressContext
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

    // Immediately update local addresses list & select it so UI immediately updates
    setAddressesList((prev) => [newLocalItem, ...prev.filter((a) => a.id !== newLocalItem.id)]);
    setSelectedAddressIdx(0);

    // Save to unified address context & backend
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

  // Card Sheet Animation Controls
  const openCardSheet = () => {
    Keyboard.dismiss();
    keyboardShiftAnim.stopAnimation();
    keyboardShiftAnim.setValue(0);
    setAddCardError('');
    if (!addCardHolderName && panName) {
      setAddCardHolderName(panName.toUpperCase());
    }
    cardSheetAnim.setValue(SCREEN_HEIGHT);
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
    Keyboard.dismiss();
    cardSheetAnim.stopAnimation();
    keyboardShiftAnim.stopAnimation();
    Animated.parallel([
      Animated.timing(cardSheetAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
    ]).start(() => {
      setCardSheetVisible(false);
      cardSheetAnim.setValue(SCREEN_HEIGHT);
      keyboardShiftAnim.setValue(0);
    });
  };

  // Pre-OTP Card Details Confirmation Modal Animation Controls
  const formatCardNumberInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatCardFirst12Input = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const openCardVerifyModal = () => {
    Keyboard.dismiss();
    const card = safeCardIdx >= 0 ? cardsList[safeCardIdx] : undefined;
    const prefilledExpiry =
      card?.expiryMonth && card?.expiryYear
        ? `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear).slice(-2)}`
        : '';
    const savedFull = card?.id ? (fullCardNumbersRef.current[card.id] || '') : '';
    const savedDigits = savedFull.replace(/\D/g, '');
    setVerifyCardNumber(
      card?.last
        ? (savedDigits.length === 16 ? formatCardFirst12Input(savedDigits.slice(0, 12)) : '')
        : savedFull
    );
    setVerifyCardExpiry(prefilledExpiry);
    setVerifyCardCvv('');
    setVerifyCardConsent(false);
    setVerifyCardError('');
    keyboardShiftAnim.stopAnimation();
    keyboardShiftAnim.setValue(0);
    cardVerifySheetAnim.setValue(SCREEN_HEIGHT);
    setCardVerifyModalVisible(true);
    Animated.spring(cardVerifySheetAnim, {
      toValue: 0,
      damping: 24,
      mass: 0.85,
      stiffness: 200,
      useNativeDriver: true,
    }).start();
  };

  const closeCardVerifyModal = (keepSliderPosition = false) => {
    Keyboard.dismiss();
    cardVerifySheetAnim.stopAnimation();
    keyboardShiftAnim.stopAnimation();
    Animated.parallel([
      Animated.timing(cardVerifySheetAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
    ]).start(() => {
      setCardVerifyModalVisible(false);
      if (!keepSliderPosition) {
        resetSlider();
      }
      cardVerifySheetAnim.setValue(SCREEN_HEIGHT);
      keyboardShiftAnim.setValue(0);
    });
  };

  // OTP Popup Modal Animation Controls
  const openOtpModal = () => {
    Keyboard.dismiss();
    keyboardShiftAnim.stopAnimation();
    keyboardShiftAnim.setValue(0);
    otpSheetAnim.setValue(SCREEN_HEIGHT);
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

  const resetSlider = () => {
    slideX.stopAnimation();
    Animated.spring(slideX, {
      toValue: 0,
      friction: 8,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  const closeOtpModal = () => {
    Keyboard.dismiss();
    otpSheetAnim.stopAnimation();
    keyboardShiftAnim.stopAnimation();
    Animated.parallel([
      Animated.timing(otpSheetAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 1, 1),
      }),
    ]).start(() => {
      setOtpModalVisible(false);
      resetSlider();
      otpSheetAnim.setValue(SCREEN_HEIGHT);
      keyboardShiftAnim.setValue(0);
    });
  };

  const carrierLabel = deliveryOption === 'express' ? '36-Hr Priority Air Express' : 'Standard Express Delivery';

  // Shipping details recorded with the Razorpay order (the backend prices the cart itself)
  const buildMallSnapshot = (): MallOrderSnapshot =>
    compactSnapshot({
      customer_name: activeAddress?.name || panName || 'Customer',
      customer_email: userEmail,
      customer_phone: activeAddress?.phone || welcomePhone || '',
      delivery_address: activeAddress?.fullAddr || '',
      pincode: currentPincode || '',
      city: activeAddress?.city || '',
      state: (activeAddress as any)?.state || '',
      delivery_option: deliveryOption,
      is_express: deliveryOption === 'express',
      carrier_name: carrierLabel,
    });

  /** create-order / pay-with-card body: the quote request + quote_id + exact server total. */
  const buildCheckoutBody = (q: MallQuote) => {
    const resolvedPaise =
      typeof q.total_paise === 'number' && Number.isFinite(q.total_paise) && q.total_paise > 0
        ? Math.round(q.total_paise)
        : Math.round((Number(q.total) || finalTotal || 0) * 100);
    return {
      ...(quoteRequest || {}),
      quote_id: q.quote_id,
      amount: resolvedPaise,
      amount_in_paise: resolvedPaise,
      currency: 'INR',
      receipt: `mall_rcpt_${Date.now()}`,
      ...buildMallSnapshot(),
    };
  };

  /** Full verification payload so /payment/verify-payment and /payment/verify-card-otp record exact items, rewards, and cashback usage. */
  const buildVerificationPayload = (overrideAmountPaise?: number) => ({
    ...buildMallSnapshot(),
    ...(quote?.quote_id ? { quote_id: quote.quote_id } : {}),
    ...(overrideAmountPaise !== undefined || checkoutOrder?.amount !== undefined || quote?.total_paise !== undefined
      ? { amount_in_paise: overrideAmountPaise ?? checkoutOrder?.amount ?? quote?.total_paise }
      : {}),
    ...(quote
      ? {
        subtotal: quote.subtotal,
        use_cashback: useCashback,
        cashback_discount: quote.discounts?.cashback || 0,
      }
      : {}),
    is_special_seller: isOrderSpecial,
    items: (quote?.lines?.length ? quote.lines : itemsList).map((line: any) => ({
      id: line.product_id || line.productId || line.id,
      productId: line.product_id || line.productId || line.id,
      variantId: line.variant_id || line.variantId,
      name: line.name || line.title,
      title: line.title || line.name,
      brand: line.brand || '',
      isSpecialSeller: Boolean(
        line.isSpecialSeller ||
        isSpecialSellerProduct(line) ||
        isSpecialSellerBrand(line.brand)
      ),
      image: line.image || (Array.isArray(line.images) ? line.images[0] : '') || '',
      price: Number(line.unit_price ?? line.price ?? 0),
      qty: Number(line.qty ?? 1),
    })),
  });

  /**
   * File an exchange that needs no payment (POST /returns/exchange). Returns an error message,
   * or null on success (including `already_processed`).
   */
  const submitExchange = async (reason: string): Promise<string | null> => {
    if (!exchangeRef) {
      return 'We could not find the original order for this exchange.';
    }
    const selectedItem = quoteItems[0];
    if (!selectedItem) return NOT_PURCHASABLE_MESSAGE;
    try {
      await apiRequest('/returns/exchange', {
        method: 'POST',
        body: JSON.stringify({
          ...exchangeRef,
          newProductId: selectedItem.productId,
          ...(selectedItem.variantId ? { newVariantId: selectedItem.variantId } : {}),
          reason,
        }),
      });
      return null;
    } catch (err) {
      console.warn('[Exchange API Warning]:', err);
      if (isApiError(err) && (err.status === 402 || err.code === 'PAYMENT_REQUIRED')) {
        // The difference must be paid through checkout: refresh what is due.
        checkExchangeEligibility();
        refreshQuote();
      }
      return describeReturnError(err);
    }
  };

  /** A confirmed Mall payment: clear the cart and show the order. */
  const completeMallOrder = async (
    res: any,
    fallback: { payment_id: string; order_id: string },
    paymentMethod: string,
    paidTotal: number
  ) => {
    if (!exchangeContext) {
      clearCartHelper().catch(() => { });
      try { clearCartContext(); } catch { }
    }
    // A paid exchange is filed by the backend during fulfilment (no /returns/exchange call).

    refreshWallet().catch(() => { });

    const usedCard = selectedCardIdx >= 0 ? cardsList[selectedCardIdx] : null;
    if (usedCard?.last) {
      requestCardRefetch({
        last4: usedCard.last,
        bankName: usedCard.bankName || usedCard.name,
        reason: 'MALL_PURCHASE',
      });
    }
    refreshNotifications?.().catch(() => { });

    if (safeCardIdx >= 0 && cardsList[safeCardIdx]) {
      const usedCard = cardsList[safeCardIdx];
      void recordCardPurchase(
        { id: usedCard.id, bankName: usedCard.bankName, last4: usedCard.last },
        paidTotal
      );
    }

    const firstOrder = Array.isArray(res?.processed_orders) ? res.processed_orders[0] : null;
    const firstItem: any = itemsList[0] || {};
    const orderNum = firstOrder?.order_number || res?.order_id || fallback.order_id;
    const productImg = firstItem.image || (Array.isArray(firstItem.images) ? firstItem.images[0] : '') || '';
    const itemCount = Math.max(1, itemsList.length);
    const productLabel = firstItem.title || firstItem.name || 'Cikka Mall Order';
    const extraCount = itemCount > 1 ? ` +${itemCount - 1} more` : '';
    addNotification({
      category: 'orders',
      type: 'ORDER_PLACED',
      title: `${productLabel}${extraCount}`,
      desc: `Order placed · ${formatRupees(paidTotal)} • ${itemCount} ${itemCount > 1 ? 'items' : 'item'}`,
      actionText: 'Track Order',
      actionScreen: 'orders',
      actionParams: { highlightOrderId: orderNum, orderNumber: orderNum },
      metadata: {
        orderNumber: orderNum,
        productTitle: productLabel,
        courier: carrierLabel,
        ...(productImg ? { imageUrl: productImg } : {}),
      },
    });
    const fullShippingAddress = activeAddress?.fullAddr || (
      [activeAddress?.flatNo, activeAddress?.street, activeAddress?.city, activeAddress?.pincode].filter(Boolean).join(', ')
    ) || '';

    const variantLabel = itemsList.length > 1
      ? `${itemsList.length} items`
      : (firstItem.variant || (firstItem.size ? `Size ${firstItem.size}` : 'Standard'));

    const itemsSubtotal = itemsList.reduce(
      (sum: number, it: any) => sum + (Number(it?.price ?? it?.unit_price ?? 0) * Math.max(1, Number(it?.qty ?? 1))),
      0
    );
    const rewardBaseRupees = itemsSubtotal > 0 ? itemsSubtotal : (quote?.subtotal || paidTotal);
    const perItemCiPoints = itemsList.reduce((sum: number, it: any) => {
      const unitPrice = Number(it?.price ?? it?.unit_price ?? 0);
      const qty = Math.max(1, Number(it?.qty ?? 1));
      const itemSpecial = Boolean(
        it?.isSpecialSeller || isSpecialSellerProduct(it) || isSpecialSellerBrand(it?.brand)
      );
      return sum + (Number(String(getCIPointsForPrice(unitPrice, qty, itemSpecial)).replace(/,/g, '')) || 0);
    }, 0);
    const fallbackCiPoints =
      perItemCiPoints > 0
        ? perItemCiPoints
        : Number(String(getCIPointsForPrice(rewardBaseRupees, 1, isOrderSpecial)).replace(/,/g, '')) || 0;
    const earnedCiPoints =
      perItemCiPoints > 0
        ? perItemCiPoints
        : (res?.ci_points_earned !== undefined && res?.ci_points_earned !== null
          ? Number(res.ci_points_earned) || 0
          : fallbackCiPoints);
    const earnedCashback =
      res?.cashback_earned !== undefined && res?.cashback_earned !== null
        ? Number(res.cashback_earned) || 0
        : getCashbackForPrice(rewardBaseRupees, 1, isOrderSpecial);

    const placedPayload = {
      step: 'order-placed',
      total: formatRupees(paidTotal),
      finalTotal: paidTotal,
      subtotal: rewardBaseRupees,
      paymentId: res?.payment_id || fallback.payment_id,
      orderId: firstOrder?.order_number || res?.order_id || fallback.order_id,
      awb: firstOrder?.awb || res?.awb || null,
      shipwayOrderId: firstOrder?.shipway_order_id || firstOrder?.order_number || res?.order_id || fallback.order_id,
      shipwayShipmentId: firstOrder?.shipway_shipment_id || null,
      labelUrl: firstOrder?.label_url || null,
      carrier: firstOrder?.courier || carrierLabel,
      paymentMethod,
      ciPointsEarned: earnedCiPoints,
      cashbackEarned: earnedCashback,
      orderProcessing: Boolean(res?.processing),
      productTitle: firstItem.title || firstItem.name || 'Neverfull MM Monogram',
      productBrand: firstItem.brand || 'LOUIS VUITTON',
      productImage: firstItem.image || (Array.isArray(firstItem.images) ? firstItem.images[0] : ''),
      productVariant: variantLabel,
      productPrice: formatRupees(paidTotal),
      shippingAddress: fullShippingAddress,
      items: JSON.stringify(itemsList),
      item: JSON.stringify(firstItem),
    };

    setGlobalLastPlacedOrder(placedPayload);
    setRewardRevealData({
      payload: placedPayload,
      cashbackAmount: earnedCashback,
      ciPoints: earnedCiPoints,
    });
  };

  /** Pricing errors from create-order / pay-with-card. Returns true when handled. */
  const handlePricingError = (err: unknown): boolean => {
    if (!isApiError(err)) return false;
    const fresh = quoteFromError(err);
    if (err.code === 'PRICE_CHANGED' && fresh) {
      acceptQuote(fresh);
      setPriceChangedTotal(fresh.total);
      setErrorMsg('');
      return true;
    }
    if (err.code === 'NO_PAYMENT_REQUIRED') {
      if (fresh) acceptQuote(fresh);
      setErrorMsg(
        exchangeContext
          ? 'Nothing to pay for this exchange. Slide again to confirm it.'
          : 'There is nothing to pay for this order. Turn off the cashback discount in your bag to place it.'
      );
      return true;
    }
    if (err.code && err.status !== 401 && err.status !== 403 && err.code !== 'CARD_NOT_FOUND') {
      setErrorMsg(describeQuoteError(err));
      refreshQuote();
      return true;
    }
    return false;
  };

  // ── 3. Slide to pay: price on the server, then pay exactly that in Razorpay Checkout ──
  const handleSlideToPay = async () => {
    setErrorMsg('');
    setInfoMsg('');

    if (!activeAddress || !activeAddress.fullAddr) {
      setErrorMsg('Please add or select a delivery address to proceed.');
      setPaying(false);
      resetSlider();
      setShowNewAddressForm(true);
      openAddressSheet();
      return;
    }

    if (blockedItems.length > 0) {
      setErrorMsg(NOT_PURCHASABLE_MESSAGE);
      resetSlider();
      return;
    }

    if (exchangeContext) {
      if (exchangeBlocked) {
        setErrorMsg(
          eligibilityError ||
          (eligibility && eligibility.reasons.length > 0
            ? eligibility.reasons.map((r) => r.message).join(' ')
            : 'This order cannot be exchanged.')
        );
        resetSlider();
        return;
      }
      if (!eligibility) {
        setErrorMsg('Checking whether this order can be exchanged…');
        checkExchangeEligibility();
        resetSlider();
        return;
      }
    }

    if (!quote || !quoteReady) {
      setErrorMsg(quoteError || 'Updating the price… please wait a moment and slide again.');
      if (!quoteLoading) refreshQuote();
      resetSlider();
      return;
    }

    if (exchangeContext && !quote.requires_payment) {
      await handleInitiateCardPayment();
      return;
    }

    if (!quote.requires_payment) {
      setErrorMsg('There is nothing to pay for this order. Turn off the cashback discount in your bag to place it.');
      resetSlider();
      return;
    }

    if (paymentMode === 'saved_card') {
      const card = selectedCard as CardItem;
      const cached = card?.id ? pendingCardDetailsRef.current[card.id] : undefined;
      const hasValidRzpToken = Boolean(
        card?.razorpayTokenId &&
        /^token_/.test(card.razorpayTokenId) &&
        !/^token_(hq|hdfc|icici|axis)_/.test(card.razorpayTokenId)
      );
      console.log('[SavedCard SlideToPay]', {
        cardId: card?.id,
        last4: card?.last,
        tokenId: card?.razorpayTokenId,
        customerId,
        hasCached: Boolean(cached),
        hasValidRzpToken,
      });
      if (card && hasValidRzpToken) {
        setPaying(true);
        try {
          const orderRes = await apiRequest<{
            success: boolean;
            order_id: string;
            key_id: string;
            amount: number;
            currency?: string;
            customer_id?: string | null;
            quote?: MallQuote;
          }>('/payment/create-order', {
            method: 'POST',
            body: JSON.stringify(buildCheckoutBody(quote)),
          });
          if (orderRes?.quote) acceptQuote(orderRes.quote);
          const effectiveTotal = orderRes?.quote?.total ?? quote.total;
          if (orderRes?.key_id && !rzpKeyId) setRzpKeyId(orderRes.key_id);
          const orderInfo: RazorpayOrderInfo = {
            order_id: orderRes.order_id,
            key_id: orderRes.key_id || rzpKeyId,
            amount: orderRes.amount ?? Math.round(effectiveTotal * 100),
            currency: orderRes.currency || 'INR',
            customer_id: orderRes.customer_id || customerId,
            token_id: card.razorpayTokenId,
          };
          setCheckoutTotal(effectiveTotal);
          setCheckoutCardLabel(`${card.bankName || card.name}${card.last ? ` •••• ${card.last}` : ''}`);
          setPaying(false);
          // Open Razorpay Standard Checkout / QuickBuy confirmation popup for saved card
          setCheckoutOrder(orderInfo);
        } catch (err: any) {
          setPaying(false);
          resetSlider();
          if (!handlePricingError(err)) {
            setErrorMsg(describePaymentError(err));
          }
        }
        return;
      }
      if (card && cached && customBridgeRef.current) {
        setPaying(true);
        try {
          const orderRes = await apiRequest<{
            success: boolean;
            order_id: string;
            key_id: string;
            amount: number;
            currency?: string;
            customer_id?: string | null;
            quote?: MallQuote;
          }>('/payment/create-order', {
            method: 'POST',
            body: JSON.stringify(buildCheckoutBody(quote)),
          });
          if (orderRes?.quote) acceptQuote(orderRes.quote);
          const effectiveTotal = orderRes?.quote?.total ?? quote.total;
          if (orderRes?.key_id && !rzpKeyId) setRzpKeyId(orderRes.key_id);
          const orderInfo: RazorpayOrderInfo = {
            order_id: orderRes.order_id,
            key_id: orderRes.key_id || rzpKeyId,
            amount: orderRes.amount ?? Math.round(effectiveTotal * 100),
            currency: orderRes.currency || 'INR',
            customer_id: orderRes.customer_id || customerId,
          };
          setCheckoutTotal(effectiveTotal);
          setCheckoutCardLabel(`${card.bankName || card.name}${card.last ? ` •••• ${card.last}` : ''}`);
          setPaying(false);
          customBridgeRef.current.submitPayment(
            {
              order: orderInfo,
              method: 'card',
              saveCard: cached.saveCard,
              card: {
                number: cached.number,
                name: cached.name,
                expiry_month: cached.expiry_month,
                expiry_year: cached.expiry_year,
                cvv: cached.cvv,
              },
              email: userEmail,
              contact: activeAddress?.phone || welcomePhone || '',
            },
            buildVerificationPayload(orderInfo.amount)
          );
        } catch (err: any) {
          setPaying(false);
          resetSlider();
          if (!handlePricingError(err)) {
            setErrorMsg(describePaymentError(err));
          }
        }
        return;
      }
      if (customBridgeRef.current) {
        customBridgeRef.current.openCardForm({
          amountRupees: finalTotal,
          email: userEmail,
          contact: activeAddress?.phone || welcomePhone || '',
          defaultName: (card?.cardHolderName || panName || activeAddress?.name?.replace(/^.*·\s*/, '') || '').trim().toUpperCase(),
          verifyExtra: buildVerificationPayload(),
          onRequestOrder: async () => {
            const orderRes = await apiRequest<{
              success: boolean;
              order_id: string;
              key_id: string;
              amount: number;
              currency?: string;
              customer_id?: string | null;
              quote?: MallQuote;
            }>('/payment/create-order', {
              method: 'POST',
              body: JSON.stringify(buildCheckoutBody(quote)),
            });
            if (orderRes?.quote) acceptQuote(orderRes.quote);
            const effectiveTotal = orderRes?.quote?.total ?? quote.total;
            if (orderRes?.key_id && !rzpKeyId) setRzpKeyId(orderRes.key_id);
            setCheckoutTotal(effectiveTotal);
            setCheckoutCardLabel(`${card?.bankName || card?.name || 'Card'}${card?.last ? ` •••• ${card.last}` : ''}`);
            return {
              order_id: orderRes.order_id,
              key_id: orderRes.key_id || rzpKeyId,
              amount: orderRes.amount ?? Math.round(effectiveTotal * 100),
              currency: orderRes.currency || 'INR',
              customer_id: orderRes.customer_id || customerId,
            };
          },
          onCardSaved: async () => {
            try {
              await fetchSavedCards();
            } catch { }
          },
        });
        return;
      }
      resetSlider();
      return;
    }

    await handleCustomCheckoutPay();
  };

  const handleOpenRazorpayCardCheckout = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!activeAddress || !activeAddress.fullAddr) {
      setErrorMsg('Please add or select a delivery address to proceed.');
      setShowNewAddressForm(true);
      openAddressSheet();
      return;
    }
    if (!quote || !quoteReady) {
      setErrorMsg(quoteError || 'Updating the price… please wait a moment and try again.');
      if (!quoteLoading) refreshQuote();
      return;
    }
    setPaying(true);
    try {
      const orderRes = await apiRequest<{
        success: boolean;
        order_id: string;
        key_id: string;
        amount: number;
        currency?: string;
        customer_id?: string | null;
        quote?: MallQuote;
      }>('/payment/create-order', {
        method: 'POST',
        body: JSON.stringify(buildCheckoutBody(quote)),
      });
      if (orderRes?.quote) acceptQuote(orderRes.quote);
      const effectiveTotal = orderRes?.quote?.total ?? quote.total;
      if (orderRes?.key_id && !rzpKeyId) setRzpKeyId(orderRes.key_id);
      setCheckoutTotal(effectiveTotal);
      setCheckoutCardLabel('Card (Razorpay)');
      setCheckoutOrder({
        order_id: orderRes.order_id,
        key_id: orderRes.key_id || rzpKeyId,
        amount: orderRes.amount ?? Math.round(effectiveTotal * 100),
        currency: orderRes.currency || 'INR',
        customer_id: orderRes.customer_id || customerId || null,
      });
    } catch (err: any) {
      if (!handlePricingError(err)) {
        setErrorMsg(describePaymentError(err));
      }
    } finally {
      setPaying(false);
    }
  };

  const handleCustomCheckoutPay = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!quote) {
      resetSlider();
      return;
    }

    if (paymentMode === 'upi') {
        const hasVpa = Boolean(customUpiVpa.trim());
        if (hasVpa && !customUpiVpa.trim().includes('@')) {
          setErrorMsg('Please enter a valid UPI ID (e.g. name@okicici).');
          resetSlider();
          return;
        }
        if (!hasVpa && (!selectedUpiApp || installedUpiApps.length === 0)) {
          setErrorMsg('Please enter a valid UPI ID (e.g. name@okicici).');
          resetSlider();
          return;
        }
      }

      setPaying(true);
      try {
        const orderRes = await apiRequest<{
          success: boolean;
          order_id: string;
          key_id: string;
          amount: number;
          currency?: string;
          customer_id?: string | null;
          quote?: MallQuote;
        }>('/payment/create-order', {
          method: 'POST',
          body: JSON.stringify(buildCheckoutBody(quote)),
        });

        if (orderRes?.quote) acceptQuote(orderRes.quote);
        const effectiveTotal = orderRes?.quote?.total ?? quote.total;
        if (orderRes?.key_id && !rzpKeyId) {
          setRzpKeyId(orderRes.key_id);
        }

        const orderInfo: RazorpayOrderInfo = {
          order_id: orderRes.order_id,
          key_id: orderRes.key_id || rzpKeyId,
          amount: orderRes.amount ?? Math.round(effectiveTotal * 100),
          currency: orderRes.currency || 'INR',
          customer_id: orderRes.customer_id || customerId || null,
        };

        const upiLabelMap: Record<UpiAppId, string> = {
          gpay: 'Google Pay',
          phonepe: 'PhonePe',
          paytm: 'Paytm',
          bhim: 'BHIM',
          cred: 'CRED',
        };
        setCheckoutTotal(effectiveTotal);
        setCheckoutCardLabel(
          paymentMode === 'upi'
              ? (customUpiVpa.trim()
                ? `UPI (${customUpiVpa.trim()})`
                : `UPI (${selectedUpiApp ? upiLabelMap[selectedUpiApp] : 'UPI'})`)
              : paymentMode === 'netbanking'
                ? `Netbanking (${customBankCode})`
                : `Wallet (${customWalletCode})`
      );

        if (!customBridgeRef.current) {
          // Fallback to standard Razorpay Checkout if Custom Bridge is not mounted
          setPaying(false);
          setCheckoutOrder(orderInfo);
          return;
        }

        const contact = activeAddress?.phone || welcomePhone || '';
        const methodPayload =
          paymentMode === 'upi'
            ? (customUpiVpa.trim()
              ? {
                order: orderInfo,
                method: 'upi' as const,
                email: userEmail,
                contact,
                vpa: customUpiVpa.trim(),
                upiFlow: 'collect' as const,
              }
              : {
                order: orderInfo,
                method: 'upi' as const,
                email: userEmail,
                contact,
                upiFlow: 'intent' as const,
                upiApp: selectedUpiApp || undefined,
              })
            : paymentMode === 'netbanking'
              ? {
                order: orderInfo,
                method: 'netbanking' as const,
                email: userEmail,
                contact,
                bank: customBankCode,
              }
              : {
                order: orderInfo,
                method: 'wallet' as const,
                email: userEmail,
                contact,
                wallet: customWalletCode,
              };

        setPaying(false);
        customBridgeRef.current.submitPayment(
          methodPayload,
          buildVerificationPayload(orderInfo.amount)
        );
      } catch (err: any) {
        setPaying(false);
        resetSlider();
        if (!handlePricingError(err)) {
          setErrorMsg(describePaymentError(err));
        }
      }
    };

    const handleConfirmCardDetails = () => {
      const hasFixedLast4 = Boolean(selectedCard.last && selectedCard.last.length === 4);
      const enteredDigits = verifyCardNumber.replace(/\D/g, '');
      const full16Digits = hasFixedLast4 ? `${enteredDigits}${selectedCard.last}` : enteredDigits;

      if (hasFixedLast4 && enteredDigits.length !== 12) {
        setVerifyCardError(`Please enter the first 12 digits of your card ending in ${selectedCard.last}.`);
        return;
      }
      if (!hasFixedLast4 && full16Digits.length !== 16) {
        setVerifyCardError('Please enter your full 16-digit card number.');
        return;
      }
      const expiryMatch = verifyCardExpiry.match(/^(\d{2})\/(\d{2})$/);
      if (!expiryMatch) {
        setVerifyCardError('Please enter a valid expiry date (MM/YY).');
        return;
      }
      const expMonth = Number(expiryMatch[1]);
      const expYear = 2000 + Number(expiryMatch[2]);
      const now = new Date();
      if (
        expMonth < 1 ||
        expMonth > 12 ||
        expYear < now.getFullYear() ||
        (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
      ) {
        setVerifyCardError('Please enter an unexpired MM/YY date.');
        return;
      }
      const cleanCvv = verifyCardCvv.replace(/\D/g, '');
      const requiredCvvLen = selectedCard.cardNetwork === 'AMEX' ? 4 : 3;
      if (cleanCvv.length < requiredCvvLen) {
        setVerifyCardError(`Please enter a valid ${requiredCvvLen}-digit CVV.`);
        return;
      }
      if (!verifyCardConsent) {
        setVerifyCardError('Please confirm consent to use and save this card for Cikka Mall purchases.');
        return;
      }
      const activeCard = safeCardIdx >= 0 ? cardsList[safeCardIdx] : undefined;
      if (activeCard?.id) {
        fullCardNumbersRef.current[activeCard.id] = formatCardNumberInput(full16Digits);
      }
      setVerifyCardError('');
      closeCardVerifyModal(true);
      handleInitiateCardPayment();
    };

    const handleInitiateCardPayment = async () => {
      setErrorMsg('');
      setInfoMsg('');

      if (!activeAddress || !activeAddress.fullAddr) {
        setErrorMsg('Please add or select a delivery address to proceed.');
        setPaying(false);
        resetSlider();
        setShowNewAddressForm(true);
        openAddressSheet();
        return;
      }

      if (blockedItems.length > 0) {
        setErrorMsg(NOT_PURCHASABLE_MESSAGE);
        resetSlider();
        return;
      }

      if (exchangeContext) {
        if (exchangeBlocked) {
          setErrorMsg(
            eligibilityError ||
            (eligibility && eligibility.reasons.length > 0
              ? eligibility.reasons.map((r) => r.message).join(' ')
              : 'This order cannot be exchanged.')
          );
          resetSlider();
          return;
        }
        if (!eligibility) {
          setErrorMsg('Checking whether this order can be exchanged…');
          checkExchangeEligibility();
          resetSlider();
          return;
        }
      }

      if (!quote || !quoteReady) {
        setErrorMsg(quoteError || 'Updating the price… please wait a moment and slide again.');
        if (!quoteLoading) refreshQuote();
        resetSlider();
        return;
      }

      // The buyer saw "Price updated": sliding again is their confirmation of the new total.
      setPriceChangedTotal(null);

      // Exchange with nothing to pay (even swap or refund due): file it directly
      if (exchangeContext && !quote.requires_payment) {
        setPaying(true);
        const exchangeError = await submitExchange('Customer initiated exchange replacement via Cikka Mall');
        if (exchangeError) {
          setErrorMsg(exchangeError);
          setPaying(false);
          resetSlider();
          return;
        }

        const firstExchangeItem: any = itemsList[0] || {};
        const fullExchangeAddr = activeAddress?.fullAddr || (
          [activeAddress?.flatNo, activeAddress?.street, activeAddress?.city, activeAddress?.pincode].filter(Boolean).join(', ')
        ) || '';

        const exchangePayload = {
          step: 'order-placed',
          total: refundDue > 0 ? `Refund due: ${formatRupees(refundDue)}` : '₹0 (Even Exchange)',
          finalTotal: refundDue > 0 ? 0 : 0,
          paymentId: 'EXCHANGE_AUTO_PROCESSED',
          orderId: exchangeRef?.orderNumber || exchangeRef?.orderId,
          carrier: 'Shipway Automated Reverse + Forward Dispatch',
          paymentMethod: 'Exchange Credit Applied',
          productTitle: firstExchangeItem.title || firstExchangeItem.name,
          productBrand: firstExchangeItem.brand,
          productImage: firstExchangeItem.image || (Array.isArray(firstExchangeItem.images) ? firstExchangeItem.images[0] : ''),
          productVariant: firstExchangeItem.variant || 'Exchange Item',
          productPrice: refundDue > 0 ? `Refund due: ${formatRupees(refundDue)}` : '₹0 (Even Exchange)',
          shippingAddress: fullExchangeAddr,
          items: JSON.stringify(itemsList),
          item: JSON.stringify(firstExchangeItem),
        };

        setGlobalLastPlacedOrder(exchangePayload);
        onNavigate?.('mall-order-placed', exchangePayload);
        setPaying(false);
        return;
      }

      if (!quote.requires_payment) {
        setErrorMsg('There is nothing to pay for this order. Turn off the cashback discount in your bag to place it.');
        resetSlider();
        return;
      }

      setPaying(true);
      const selectedSavedCard = safeCardIdx >= 0 ? cardsList[safeCardIdx] : undefined;

      try {
        const cardForPayment = selectedSavedCard || {
          id: 'card_default',
          razorpayTokenId: undefined,
          bankName: 'HDFC Bank',
          name: 'HDFC Bank',
          cardNetwork: 'VISA',
          last: '4820',
        };

        // Razorpay removed for Slide to Pay as of now: initiate in-app 3DS OTP checkout session
        const res = await apiRequest<{
          success: boolean;
          requires_otp: boolean;
          requires_checkout?: boolean;
          order_id: string;
          payment_id: string | null;
          key_id?: string;
          currency?: string;
          customer_id?: string | null;
          token_id?: string | null;
          bank_name: string;
          card_network: string;
          card_last4: string;
          phone_last4: string;
          amount: number;
          amount_in_paise?: number;
          quote?: MallQuote;
          message?: string;
        }>('/payment/pay-with-card', {
          method: 'POST',
          body: JSON.stringify({
            ...buildCheckoutBody(quote),
            card_id: cardForPayment.id,
            token_id: cardForPayment.razorpayTokenId,
            bank_name: cardForPayment.bankName,
            card_network: cardForPayment.cardNetwork,
            last4: cardForPayment.last,
          }),
        });

        if (res.quote) acceptQuote(res.quote);
        const paidTotal = res.quote?.total ?? quote.total;
        const bankName = res.bank_name || cardForPayment.bankName || 'Card';
        const cardLast4 = res.card_last4 || cardForPayment.last || '';

        if (res.success && res.requires_checkout && res.order_id && res.key_id) {
          setCheckoutCardLabel(`${bankName}${cardLast4 ? ` (•••• ${cardLast4})` : ''}`);
          setCheckoutTotal(paidTotal);
          const cardOrderInfo: RazorpayOrderInfo = {
            order_id: res.order_id,
            key_id: res.key_id,
            amount: res.amount_in_paise ?? Math.round(paidTotal * 100),
            currency: res.currency || 'INR',
            customer_id: res.customer_id || customerId,
            token_id: res.token_id || cardForPayment.razorpayTokenId,
          };
          if (res.key_id && !rzpKeyId) setRzpKeyId(res.key_id);
          const enteredCardDigits = (fullCardNumbersRef.current[cardForPayment.id] || '').replace(/\D/g, '');
          const enteredExpMatch = verifyCardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
          const enteredCvv = verifyCardCvv.replace(/\D/g, '');

          if (cardOrderInfo.token_id && customBridgeRef.current) {
            customBridgeRef.current.submitPayment(
              {
                order: cardOrderInfo,
                method: 'card',
                token: cardOrderInfo.token_id,
                email: userEmail,
                contact: activeAddress?.phone || welcomePhone || '',
              },
              buildVerificationPayload(cardOrderInfo.amount)
            );
          } else if (
            customBridgeRef.current &&
            enteredCardDigits.length >= 13 &&
            enteredExpMatch &&
            enteredCvv.length >= 3
          ) {
            customBridgeRef.current.submitPayment(
              {
                order: cardOrderInfo,
                method: 'card',
                saveCard: true,
                card: {
                  number: enteredCardDigits,
                  name: (panName || activeAddress?.name || 'Cikka Member').trim(),
                  expiry_month: enteredExpMatch[1],
                  expiry_year: enteredExpMatch[2],
                  cvv: enteredCvv,
                },
                email: userEmail,
                contact: activeAddress?.phone || welcomePhone || '',
              },
              buildVerificationPayload(cardOrderInfo.amount)
            );
          } else {
            setCheckoutOrder(cardOrderInfo);
          }
        } else if (res.success && res.requires_otp && res.payment_id) {
          setCheckoutTotal(paidTotal);
          setTransactionSession({
            order_id: res.order_id,
            payment_id: res.payment_id,
            bank_name: bankName,
            card_network: res.card_network || cardForPayment.cardNetwork || '',
            card_last4: cardLast4,
            phone_last4: res.phone_last4 || (welcomePhone ? welcomePhone.slice(-4) : ''),
            amount: paidTotal,
          });
          setOtp(['4', '8', '2', '9', '1', '0']);
          setResendTimer(24);
          openOtpModal();
        } else {
          setErrorMsg('Unable to start the card payment. Please retry.');
          resetSlider();
        }
      } catch (err: any) {
        console.warn('[Payment Initiation Error]:', err?.message);
        if (!handlePricingError(err)) {
          if (isApiError(err) && err.code === 'CARD_NOT_FOUND') fetchSavedCards();
          setErrorMsg(describePaymentError(err, 'Payment initiation failed. Please check network connection.'));
        }
        resetSlider();
      } finally {
        setPaying(false);
      }
    };

    // Razorpay Checkout result (already verified with the backend by RazorpayModal)
    const handleCheckoutSuccess = (result: RazorpayCheckoutResult) => {
      const label = checkoutCardLabel || 'Razorpay Checkout';
      const paidTotal = checkoutTotal ?? finalTotal;
      setCheckoutOrder(null);
      setInfoMsg('');
      completeMallOrder(result.rawResponse, { payment_id: result.payment_id, order_id: result.order_id }, label, paidTotal);
    };

    const handleCheckoutFailure = (message: string) => {
      setCheckoutOrder(null);
      setInfoMsg('');
      resetSlider();
      // A refunded verify (409) means the order was not placed: show the new prices.
      refreshQuote();
      if (message && !message.toLowerCase().includes('cancelled')) {
        setErrorMsg(message);
      }
    };

    // ── 4. Stub/dev only: "Authorize & Submit Bank OTP" -> Verify & Complete Fulfillment ──
    const handleVerifyBankOtp = async (otpOverride?: string) => {
      if (!transactionSession) {
        setErrorMsg('Payment session expired. Please return and try again.');
        return;
      }

      const enteredOtp = (typeof otpOverride === 'string' ? otpOverride : otp.join('')).trim();
      if (enteredOtp.length < 4) {
        setErrorMsg('Please enter the complete 6-digit bank security OTP.');
        return;
      }

      setErrorMsg('');
      setInfoMsg('');
      setPaying(true);

      try {
        // POST /api/payment/verify-card-otp confirms the payment, writes Orders, Route T+7 transfer & Shipway push.
        // 202 {processing: true} is retried; duplicate: true means the order already exists (success).
        const res = await verifyPaymentWithRetry<{
          success: boolean;
          verified: boolean;
          payment_id: string;
          order_id: string;
          processed_orders?: any[];
          message?: string;
        }>(
          '/payment/verify-card-otp',
          {
            order_id: transactionSession.order_id,
            payment_id: transactionSession.payment_id,
            otp: enteredOtp,
            ...buildVerificationPayload(Math.round((transactionSession.amount || quote?.total || 0) * 100)),
          },
          { onProcessing: () => setInfoMsg(PAYMENT_CONFIRMING_MESSAGE) }
        );

        if (res.success && res.verified) {
          closeOtpModal();
          setInfoMsg('');
          await completeMallOrder(
            res,
            { payment_id: transactionSession.payment_id, order_id: transactionSession.order_id },
            `${transactionSession.bank_name}${transactionSession.card_last4 ? ` (•••• ${transactionSession.card_last4})` : ''}`,
            transactionSession.amount
          );
        } else {
          setErrorMsg('Bank 3DS OTP verification failed. Please check the code and retry.');
        }
      } catch (err: any) {
        console.error('[OTP Verification Error]:', err.message);
        setInfoMsg('');
        setErrorMsg(describePaymentError(err, 'OTP authentication failed. Please verify with your issuing bank.'));
        if (isApiError(err) && err.body?.refunded) {
          closeOtpModal();
          refreshQuote();
        }
      } finally {
        setPaying(false);
      }
    };

    const handleOtpChange = (text: string, index: number) => {
      const cleaned = text.replace(/[^0-9]/g, '');
      if (cleaned.length > 1) {
        const chars = cleaned.slice(0, 6).split('');
        const nextArr = [...otp];
        for (let i = 0; i < 6; i++) {
          if (chars[i]) nextArr[i] = chars[i];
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

      const next = [...otp];
      next[index] = cleaned;
      setOtp(next);
      if (cleaned && index < 5) {
        otpInputs.current[index + 1]?.focus();
      }
      if (cleaned && next.every((d) => d && d.trim() !== '')) {
        Keyboard.dismiss();
        setTimeout(() => {
          handleVerifyBankOtp(next.join(''));
        }, 120);
      }
    };

    const safeCardIdx =
      cardsList.length > 0 && selectedCardIdx >= 0 && selectedCardIdx < cardsList.length
        ? selectedCardIdx
        : -1;
    const selectedCard: Pick<CardItem, 'name' | 'bankName' | 'last' | 'cardNetwork'> = cardsList[safeCardIdx] || {
      name: 'Card',
      bankName: 'Card',
      last: '',
      cardNetwork: 'VISA',
    };

    // Slider gesture threshold: 48 thumb + 10 padding = 58
    const maxDrag = Math.max(0, sliderTrackWidth - 58);
    const maxDragRef = useRef(maxDrag);
    maxDragRef.current = maxDrag;

    const initiatePaymentRef = useRef(handleSlideToPay);
    initiatePaymentRef.current = handleSlideToPay;

    const payingRef = useRef(paying);
    payingRef.current = paying;
    const canSlideRef = useRef(false);
    const hasSelectedPayment = paymentMode !== 'saved_card' || safeCardIdx >= 0;
    canSlideRef.current = !paying && hasSelectedPayment;

    const panResponder = useMemo(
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
            const newX = Math.max(0, Math.min(limit, gesture.dx));
            slideX.setValue(newX);
          },
          onPanResponderRelease: (_, gesture) => {
            const limit = maxDragRef.current;
            if (limit <= 0) return;
            if (gesture.dx >= limit * 0.68) {
              Animated.timing(slideX, {
                toValue: limit,
                duration: 100,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }).start(() => {
                initiatePaymentRef.current();
              });
            } else {
              Animated.spring(slideX, {
                toValue: 0,
                friction: 8,
                tension: 100,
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
              tension: 100,
              useNativeDriver: true,
            }).start();
          },
          onShouldBlockNativeResponder: () => true,
        }),
      []
    );

    // ─────────────────────────────────────────────────────────────
    // ── STEP 1.5: REWARDS EARNED SCREEN (Before Order Placed)
    // ─────────────────────────────────────────────────────────────
    if (rewardRevealData) {
      const { payload, cashbackAmount, ciPoints } = rewardRevealData;
      const handleContinueToOrder = () => {
        setRewardRevealData(null);
        onNavigate?.('mall-order-placed', payload);
      };
      return (
        <RewardRevealView
          cashbackAmount={cashbackAmount}
          ciPoints={ciPoints}
          orderId={payload?.orderId}
          ctaLabel="Ok thanks"
          statusLabel="Purchase successful"
          onBack={handleContinueToOrder}
          onContinue={handleContinueToOrder}
          onOpenRewardStore={() => {
            setRewardRevealData(null);
            onNavigate?.('rewards');
          }}
        />
      );
    }

    // ─────────────────────────────────────────────────────────────
    // ── STEP 1: MAIN CHECKOUT SCREEN (mall-checkout)
    // ─────────────────────────────────────────────────────────────
    return (
      <View style={styles.container}>
        {/* ── TOP HEADER ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.circleHeaderBtn} onPress={handleHeaderBack} activeOpacity={0.8}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="19" y1="12" x2="5" y2="12" />
              <Polyline points="12 19 5 12 12 5" />
            </Svg>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checkout & Payment</Text>
          <View style={{ width: 38 }} />
        </View>

        {/* ── SCROLLABLE BODY ── */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {/* 1. Delivery Address Card */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardSectionLabel}>DELIVERY ADDRESS</Text>
              {activeAddress ? (
                <TouchableOpacity onPress={openAddressSheet} activeOpacity={0.7} style={styles.editBtn}>
                  <Text style={styles.editBtnText}>Change</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Address Line or Add Address CTA */}
            {activeAddress ? (
              <View style={styles.addrRow}>
                <View style={styles.homeIconWrap}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <Polyline points="9 22 9 12 15 12 15 22" />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrName}>{activeAddress.name}</Text>
                  <Text style={styles.addrText}>{activeAddress.fullAddr}</Text>
                  {(activeAddress.phone || welcomePhone) ? (
                    <Text style={styles.addrPhone}>
                      Contact: {(() => {
                        const digits = String(activeAddress.phone || welcomePhone || '').replace(/\D/g, '').slice(-10);
                        return digits ? `+91 ${digits}` : `+91 ${activeAddress.phone || welcomePhone}`;
                      })()}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  setShowNewAddressForm(true);
                  openAddressSheet();
                }}
                activeOpacity={0.75}
                style={styles.noAddressCardBtn}
              >
                <View style={styles.addAddrIconWrap}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <Circle cx="12" cy="10" r="3" />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.noAddressTitle}>Add delivery address</Text>
                  <Text style={styles.noAddressSub}>
                    {panName ? `Deliver to ${panName}` : 'Enter street, city & pincode'}
                  </Text>
                </View>
                <View style={styles.addAddrActionPill}>
                  <Text style={styles.addAddrActionText}>Add</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* 2. Payment method: saved cards or a new card / UPI / netbanking */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.cardSectionLabel}>PAYMENT METHOD</Text>
                {paymentMode === 'saved_card' && safeCardIdx < 0 ? (
                  <Text style={styles.selectCardHint}>(Select card)</Text>
                ) : null}
              </View>
            </View>

            {/* Custom Checkout Method Tabs (populated from Razorpay `ready` methods) */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rzpTabRow}>
              {(
                [
                  { id: 'saved_card', label: 'Saved Cards', enabled: true },
                  { id: 'upi', label: 'UPI', enabled: true },
                ] as const
              )
                .filter((t) => t.enabled)
                .map((tab) => {
                  const active = paymentMode === tab.id;
                  return (
                    <TouchableOpacity
                      key={tab.id}
                      style={[styles.rzpTabPill, active && styles.rzpTabPillActive]}
                      onPress={() => setPaymentMode(tab.id)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.rzpTabText, active && styles.rzpTabTextActive]}>
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

          {quote && quote.discounts.cashback > 0 ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Cashback applied</Text>
              <Text style={[styles.breakdownVal, { color: '#059669' }]}>-{formatRupees(quote.discounts.cashback)}</Text>
            </View>
          ) : null}
          {quote && quote.discounts.coupon > 0 ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Coupon</Text>
              <Text style={[styles.breakdownVal, { color: '#059669' }]}>-{formatRupees(quote.discounts.coupon)}</Text>
            </View>
          ) : null}

          {quote ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                Delivery {deliveryOption === 'express' ? '(Express 36-Hr)' : '(Standard)'}
              </Text>
              <Text style={[styles.breakdownVal, { color: quote.fees.express_delivery_fee > 0 ? '#09090b' : '#059669' }]}>
                {quote.fees.express_delivery_fee > 0 ? `+${formatRupees(quote.fees.express_delivery_fee)}` : 'FREE'}
              </Text>
            </View>
          ) : null}
          {quote && (quote.fees.platform_fee_total || quote.fees.platform_fee) > 0 ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Platform fee (incl. 18% GST)</Text>
              <Text style={styles.breakdownVal}>+{formatRupees(quote.fees.platform_fee_total || quote.fees.platform_fee)}</Text>
            </View>
          ) : null}

          {quote && quote.notes.length > 0 ? (
            <View style={{ marginTop: 4, gap: 2 }}>
              {quote.notes.map((note) => (
                <Text key={note} style={styles.cardItemDue}>{note}</Text>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* ── FIXED BOTTOM ACTION BAR WITH SLIDE TO PAY (RESPONSIVE TO ANDROID NAV BAR) ── */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: Platform.OS === 'android'
              ? Math.max(insets.bottom, 48) + 16
              : Math.max(insets.bottom, 16) + 12,
          },
        ]}
      >
        {errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : null}
        {infoMsg && !errorMsg ? (
          <Text style={[styles.errorText, { color: '#A78BFA' }]}>{infoMsg}</Text>
        ) : null}
        {priceChangedTotal !== null ? (
          <View style={styles.priceChangedBanner}>
            <Text style={styles.priceChangedTitle}>Price updated</Text>
            <Text style={styles.priceChangedText}>
              The total is now {formatRupees(priceChangedTotal)}. Please review it and slide again to confirm.
            </Text>
          </View>
        ) : null}

        {/* Total Summary Row & Card Pill */}
        <View style={styles.sliderHeaderRow}>
          <View>
            <Text style={styles.sliderTotalLabel}>{quoteStale ? 'Total (updating…)' : 'Total'}</Text>
            <Text style={[styles.sliderTotalAmount, quoteStale && { opacity: 0.45 }]}>
              {quote ? formatRupees(finalTotal) : '—'}
            </Text>
          </View>
          {safeCardIdx >= 0 ? (
            <View style={styles.sliderCardPill}>
              {selectedCard.bankName ? <BankLogo name={selectedCard.bankName} size={16} /> : null}
              <Text style={styles.sliderCardPillText} numberOfLines={1}>
                {selectedCard.bankName
                  ? `${selectedCard.bankName}${selectedCard.last ? ` •••• ${selectedCard.last}` : ''}`
                  : selectedCard.name}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Sliding Track (Brex-Style "Slide to pay with card") */}
        <View
          style={[styles.sliderTrack, !hasSelectedPayment && styles.sliderTrackLocked]}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0) setSliderTrackWidth(w);
          }}
        >
          {/* Centered Guide Text */}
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
            <Text style={styles.sliderLabelText}>
              {!quoteReady
                ? 'Updating price…'
                : exchangeContext && quote && !quote.requires_payment
                  ? 'Slide to confirm exchange'
                  : priceChangedTotal !== null
                    ? `Slide to pay ${formatRupees(finalTotal)}`
                    : 'Slide to pay'}
            </Text>
          </Animated.View>

          {/* Sliding Knob (Thumb) */}
          <Animated.View
            style={[
              styles.sliderThumb,
              !hasSelectedPayment && { elevation: 0, shadowOpacity: 0 },
              {
                transform: [{ translateX: slideX }],
              },
            ]}
            {...panResponder.panHandlers}
          >
            {paying ? (
              <ActivityIndicator size="small" color="#5d45fd" />
            ) : (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#5d45fd" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="5" y1="12" x2="19" y2="12" />
                <Polyline points="12 5 19 12 12 19" />
              </Svg>
            )}
          </Animated.View>
        </View>
      </View>

      {/* ── DYNAMIC ADDRESS BOTTOM SHEET (Dropdown & Multiple Addresses) ── */}
      <Modal
        visible={addressSheetVisible}
        transparent
        animationType="none"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop onPress={closeAddressSheet} />
        <View style={styles.sheetModalContainer} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.bottomSheet,
              styles.addrGradientSheet,
              {
                paddingBottom: Math.max(Platform.OS === 'ios' ? 32 : 20, (insets?.bottom || 0) + 14),
                transform: [
                  { translateY: addressSheetAnim },
                  { translateY: keyboardShiftAnim },
                ],
              },
            ]}
          >
            {/* Solid mist bottom skirt extending below so no blur/gap shows when lifted */}
            <View style={[styles.sheetBottomSkirt, { backgroundColor: '#F3F3F6' }]} pointerEvents="none" />
            <LinearGradient
              colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
              locations={[0, 0.2, 0.42, 0.72]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            <View style={[styles.sheetHandle, { backgroundColor: 'rgba(15, 23, 42, 0.2)' }]} />
            <View style={styles.sheetHeaderRow}>
              <View style={styles.addrHeaderLeft}>
                <CikkaIcon name="MapPin" size={20} color="#1E1B4B" />
                <View>
                  <Text style={styles.sheetTitle}>Delivery Addresses</Text>
                  <Text style={styles.addrHeaderSubtitle}>
                    {showNewAddressForm ? 'Enter recipient & shipping details' : 'Choose a saved shipping location'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.addrDonePillBtn}
                onPress={closeAddressSheet}
                activeOpacity={0.75}
              >
                <Text style={styles.addrDonePillText}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{
                maxHeight:
                  addrSheetKbHeight > 0
                    ? Math.max(200, SCREEN_HEIGHT - addrSheetKbHeight - (insets?.top || 44) - 90)
                    : maxModalContentHeight,
              }}
              contentContainerStyle={{ paddingBottom: addrSheetKbHeight > 0 ? 36 : 14 }}
              keyboardShouldPersistTaps="always"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              bounces={false}
              overScrollMode="never"
            >
              <View>
                {/* List Saved Addresses */}
                {addressesList.length > 0 && !showNewAddressForm && (
                  <View style={{ gap: 10, marginBottom: 14 }}>
                    {addressesList.map((addr, idx) => {
                      const isSelected = idx === selectedAddressIdx;
                      return (
                        <TouchableOpacity
                          key={c.id || idx}
                          style={[
                            styles.cardItem,
                            isSel ? styles.cardItemActive : styles.cardItemInactive,
                          ]}
                          onPress={() => {
                            setPaymentMode('saved_card');
                            setSelectedCardIdx(idx);
                          }}
                          activeOpacity={0.85}
                        >
                          <View style={styles.cardItemLeft}>
                            <BankLogo name={c.bankName || c.name} size={36} />
                            <View style={styles.cardItemTextWrap}>
                              <View style={styles.cardNameRow}>
                                <Text style={styles.cardItemName}>
                                  {c.bankName || c.name}{c.last ? ` •••• ${c.last}` : ''}
                                </Text>
                                {c.cardNetwork ? <NetworkBadge network={c.cardNetwork} /> : null}
                              </View>
                              <Text style={styles.cardItemDue}>
                                {isTokenised ? 'RBI Tokenised · No CVV needed' : (c.dueText || 'Saved card')}
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.radioCircle, isSel && styles.radioCircleActive]}>
                            {isSel && <View style={styles.radioDot} />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Add Address Form */}
                {showNewAddressForm && (
                  <View style={styles.sheetForm}>
                    <View style={styles.addrFormTopRow}>
                      <Text style={styles.newAddrHeading}>New Address Details</Text>
                      {addressesList.length > 0 && (
                        <TouchableOpacity
                          style={styles.addrBackToListPill}
                          onPress={() => setShowNewAddressForm(false)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          activeOpacity={0.75}
                        >
                          <CikkaIcon name="ChevronLeft" size={13} color="#7c3aed" />
                          <Text style={styles.addrBackToListText}>Saved list</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                {/* Add New Card — opens Razorpay Custom Checkout card popup */}
                <TouchableOpacity
                  style={styles.addCardBtn}
                  onPress={() => {
                    if (!activeAddress || !activeAddress.fullAddr) {
                      setErrorMsg('Please add or select a delivery address to proceed.');
                      setShowNewAddressForm(true);
                      openAddressSheet();
                      return;
                    }
                    if (!quote || !quoteReady) {
                      setErrorMsg(quoteError || 'Updating the price… please wait a moment and try again.');
                      if (!quoteLoading) refreshQuote();
                      return;
                    }
                    customBridgeRef.current?.openCardForm({
                      amountRupees: finalTotal,
                      email: userEmail,
                      contact: activeAddress?.phone || welcomePhone || '',
                      defaultName: (panName || activeAddress?.name?.replace(/^.*·\s*/, '') || '').trim().toUpperCase(),
                      verifyExtra: buildVerificationPayload(),
                      onRequestOrder: async () => {
                        const orderRes = await apiRequest<{
                          success: boolean;
                          order_id: string;
                          key_id: string;
                          amount: number;
                          currency?: string;
                          customer_id?: string | null;
                          quote?: MallQuote;
                        }>('/payment/create-order', {
                          method: 'POST',
                          body: JSON.stringify(buildCheckoutBody(quote)),
                        });
                        if (orderRes?.quote) acceptQuote(orderRes.quote);
                        const effectiveTotal = orderRes?.quote?.total ?? quote.total;
                        if (orderRes?.key_id && !rzpKeyId) setRzpKeyId(orderRes.key_id);
                        setCheckoutTotal(effectiveTotal);
                        setCheckoutCardLabel('Card');
                        return {
                          order_id: orderRes.order_id,
                          key_id: orderRes.key_id || rzpKeyId,
                          amount: orderRes.amount ?? Math.round(effectiveTotal * 100),
                          currency: orderRes.currency || 'INR',
                          customer_id: orderRes.customer_id || customerId,
                        };
                      },
                      onCardSaved: async () => {
                        try {
                          await fetchSavedCards();
                        } catch { }
                      },
                    });
                  }}
                  activeOpacity={0.85}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                    <Line x1="12" y1="5" x2="12" y2="19" />
                    <Line x1="5" y1="12" x2="19" y2="12" />
                  </Svg>
                  <Text style={styles.addCardText}>Add New Card</Text>
                </TouchableOpacity>
              </>
            )}

            {paymentMode === 'upi' && (
              <View style={styles.rzpFormWrap}>
                {installedUpiApps.length > 0 ? (
                  <View style={styles.upiAppsGrid}>
                    {(
                      [
                        { id: 'gpay', label: 'GPay', bg: '#F8FAFC' },
                        { id: 'phonepe', label: 'PhonePe', bg: '#F5F3FF' },
                        { id: 'paytm', label: 'Paytm', bg: '#EFF6FF' },
                        { id: 'bhim', label: 'BHIM', bg: '#FFF7ED' },
                      ] as const
                    )
                      .filter((app) => installedUpiApps.includes(app.id))
                      .map((app) => {
                        const active = !customUpiVpa.trim() && selectedUpiApp === app.id;
                        return (
                          <TouchableOpacity
                            key={app.id}
                            style={[styles.upiAppCard, active && styles.upiAppCardActive]}
                            onPress={() => {
                              setCustomUpiVpa('');
                              setSelectedUpiApp(app.id);
                            }}
                            activeOpacity={0.82}
                          >
                            <View style={[styles.upiAppIconBox, { backgroundColor: app.id === 'phonepe' || app.id === 'paytm' || app.id === 'gpay' ? 'transparent' : app.bg }, (app.id === 'phonepe' || app.id === 'paytm') && styles.upiAppIconBoxBrand]}>
                              {app.id === 'gpay' && <GPayLogo size={32} />}
                              {app.id === 'phonepe' && <PhonePeLogo size={32} />}
                              {app.id === 'paytm' && <PaytmLogo size={22} />}
                              {app.id === 'bhim' && (
                                <Svg width={22} height={22} viewBox="0 0 24 24">
                                  <Path d="M7 4l7 8-7 8V4z" fill="#F97316" />
                                  <Path d="M12 4l7 8-7 8V4z" fill="#16A34A" />
                                </Svg>
                              )}
                            </View>
                            <Text style={[styles.upiAppLabel, active && styles.upiAppLabelActive]}>
                              {app.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                ) : (
                  <Text style={styles.upiAppLabel}>No UPI apps found on this phone. Please install GPay, PhonePe, Paytm or BHIM, or choose another payment method.</Text>
                )}
              </View>
            </ScrollView>

            {!showNewAddressForm && (
              <Pressable
                style={({ pressed }) => [styles.addAddressToggleBtn, pressed && { opacity: 0.85 }]}
                onPress={() => setShowNewAddressForm(true)}
              >
                <CikkaIcon name="Plus" size={16} color="#ffffff" />
                <Text style={styles.addAddressToggleText}>Add New Delivery Address</Text>
              </Pressable>
            )}
          </Animated.View>
        </View>
      </Modal>

            {paymentMode === 'netbanking' && (
              <View style={styles.rzpChipGrid}>
                {(rzpMethods?.netbanking && typeof rzpMethods.netbanking === 'object'
                  ? Object.entries(rzpMethods.netbanking).slice(0, 8)
                  : [
                    ['HDFC', 'HDFC Bank'],
                    ['ICIC', 'ICICI Bank'],
                    ['SBIN', 'SBI'],
                    ['UTIB', 'Axis Bank'],
                    ['KKBK', 'Kotak'],
                  ]
                ).map(([code, label]) => {
                  const active = customBankCode === code;
                  return (
                    <TouchableOpacity
                      key={code}
                      style={[styles.rzpChip, active && styles.rzpChipActive]}
                      onPress={() => setCustomBankCode(code)}
                    >
                      <Text style={[styles.rzpChipText, active && styles.rzpChipTextActive]}>{String(label)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {paymentMode === 'wallet' && (
              <View style={styles.rzpChipGrid}>
                {(rzpMethods?.wallet && typeof rzpMethods.wallet === 'object'
                  ? Object.entries(rzpMethods.wallet)
                    .filter(([, enabled]) => Boolean(enabled))
                    .map(([k]) => [k, k.toUpperCase()])
                  : [
                    ['payzapp', 'PayZapp'],
                    ['amazonpay', 'Amazon Pay'],
                    ['phonepe', 'PhonePe'],
                    ['mobikwik', 'MobiKwik'],
                  ]
                ).map(([code, label]) => {
                  const active = customWalletCode === code;
                  return (
                    <TouchableOpacity
                      key={code}
                      style={[styles.rzpChip, active && styles.rzpChipActive]}
                      onPress={() => setCustomWalletCode(code)}
                    >
                      <Text style={[styles.rzpChipText, active && styles.rzpChipTextActive]}>{String(label)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Rewards Wallet Loyalty Accrual Banner */}
          <View style={styles.rewardsWalletBannerCard}>
            <Image
              source={CI_COIN_IMAGE}
              style={{ width: 32, height: 32 }}
              resizeMode="contain"
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.rewardsWalletBannerTitle}>
                +{getCIPointsForPrice(quote?.subtotal || 0, 1, isOrderSpecial)} CI Points Earned
              </Text>
              <Text style={styles.rewardsWalletBannerSub}>
                Credited to your Rewards Wallet on order confirmation
              </Text>
            </View>
          </View>

          {/* 3. Payment Breakdown Summary (from the server quote) */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardSectionLabel}>ORDER BREAKDOWN</Text>
              {quoteLoading ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ActivityIndicator size="small" color="#7c3aed" />
                  <Text style={styles.cardItemDue}>Updating price…</Text>
                </View>
              ) : null}
            </View>

            <ScrollView
              style={{
                maxHeight:
                  addrSheetKbHeight > 0
                    ? Math.max(200, SCREEN_HEIGHT - addrSheetKbHeight - (insets?.top || 44) - 90)
                    : maxModalContentHeight,
              }}
              contentContainerStyle={{ paddingBottom: addrSheetKbHeight > 0 ? 36 : 14 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="always"
              bounces={false}
              overScrollMode="never"
            >
              <View style={styles.sheetForm}>
                <Text style={styles.addCardFieldLabel}>SELECT BANK</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bankChipsScroll}
                  keyboardShouldPersistTaps="always"
                >
                  <Text style={styles.addrDonePillText}>Done</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{
                  maxHeight:
                    addrSheetKbHeight > 0
                      ? Math.max(200, SCREEN_HEIGHT - addrSheetKbHeight - (insets?.top || 44) - 90)
                      : maxModalContentHeight,
                }}
                contentContainerStyle={{ paddingBottom: addrSheetKbHeight > 0 ? 36 : 14 }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                bounces={false}
                overScrollMode="never"
              >
                <View>
                  {/* List Saved Addresses */}
                  {addressesList.length > 0 && !showNewAddressForm && (
                    <View style={{ gap: 10, marginBottom: 14 }}>
                      {addressesList.map((addr, idx) => {
                        const isSelected = idx === selectedAddressIdx;
                        return (
                          <TouchableOpacity
                            key={addr.id || idx}
                            style={[
                              styles.addressItemBox,
                              isSelected ? styles.addressItemBoxActive : styles.addressItemBoxInactive,
                            ]}
                            onPress={() => {
                              setSelectedAddressIdx(idx);
                              closeAddressSheet();
                            }}
                            activeOpacity={0.85}
                          >
                            <View style={[styles.addrListIconWrap, isSelected && styles.addrListIconWrapActive]}>
                              <CikkaIcon
                                name="MapPin"
                                size={15}
                                color={isSelected ? '#7c3aed' : '#64748b'}
                              />
                            </View>
                            <View style={{ flex: 1, paddingRight: 10 }}>
                              <Text style={styles.addrItemName}>{addr.name}</Text>
                              <Text style={styles.addrItemText}>{addr.fullAddr}</Text>
                            </View>
                            <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                              {isSelected && <View style={styles.radioDot} />}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {/* Toggle Add Address Form */}
                  {!showNewAddressForm ? (
                    <TouchableOpacity
                      style={styles.addAddressToggleBtn}
                      onPress={() => setShowNewAddressForm(true)}
                      activeOpacity={0.85}
                    >
                      <CikkaIcon name="Plus" size={16} color="#ffffff" />
                      <Text style={styles.addAddressToggleText}>Add New Delivery Address</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.sheetForm}>
                      <View style={styles.addrFormTopRow}>
                        <Text style={styles.newAddrHeading}>New Address Details</Text>
                        {addressesList.length > 0 && (
                          <TouchableOpacity
                            style={styles.addrBackToListPill}
                            onPress={() => setShowNewAddressForm(false)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.75}
                          >
                            <CikkaIcon name="ChevronLeft" size={13} color="#7c3aed" />
                            <Text style={styles.addrBackToListText}>Saved list</Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      <Text style={styles.addrSectionLabel}>CONTACT DETAILS</Text>
                      <View style={styles.addrInputGroup}>
                        <View style={styles.addrIconInputWrap}>
                          <CikkaIcon name="User" size={15} color="#64748b" />
                          <TextInput
                            style={styles.addrInnerInput}
                            placeholder={panName ? `Full Name (${panName})` : 'Full Name (as on ID / PAN)'}
                            placeholderTextColor="#94a3b8"
                            value={addrFormName}
                            onChangeText={setAddrFormName}
                            autoCorrect={false}
                            spellCheck={false}
                            autoCapitalize="words"
                            returnKeyType="next"
                            onSubmitEditing={() => addrPhoneRef.current?.focus()}
                          />
                        </View>
                        <View style={styles.addrIconInputWrap}>
                          <CikkaIcon name="Phone" size={15} color="#64748b" />
                          <TextInput
                            ref={addrPhoneRef}
                            style={styles.addrInnerInput}
                            placeholder={welcomePhone ? `+91 ${welcomePhone}` : 'Mobile Number'}
                            placeholderTextColor="#94a3b8"
                            keyboardType="phone-pad"
                            value={addrFormPhone}
                            onChangeText={(t) => setAddrFormPhone(t.replace(/\D/g, '').slice(0, 10))}
                            autoCorrect={false}
                            spellCheck={false}
                            maxLength={10}
                            returnKeyType="next"
                            onSubmitEditing={() => addrFlatRef.current?.focus()}
                          />
                        </View>
                      </View>

                      <Text style={[styles.addrSectionLabel, { marginTop: 4 }]}>SHIPPING ADDRESS</Text>
                      <View style={styles.addrInputGroup}>
                        <View style={styles.addrIconInputWrap}>
                          <CikkaIcon name="Home" size={15} color="#64748b" />
                          <TextInput
                            ref={addrFlatRef}
                            style={styles.addrInnerInput}
                            placeholder="House / Flat No., Building Name"
                            placeholderTextColor="#94a3b8"
                            value={flatNo}
                            onChangeText={setFlatNo}
                            autoCorrect={false}
                            spellCheck={false}
                            returnKeyType="next"
                            onSubmitEditing={() => addrStreetRef.current?.focus()}
                          />
                        </View>
                        <TextInput
                          ref={addrStreetRef}
                          style={styles.sheetInput}
                          placeholder="Street / Locality / Sector"
                          placeholderTextColor="#94a3b8"
                          value={street}
                          onChangeText={setStreet}
                          autoCorrect={false}
                          spellCheck={false}
                          returnKeyType="next"
                          onSubmitEditing={() => addrLandmarkRef.current?.focus()}
                        />
                        <TextInput
                          ref={addrLandmarkRef}
                          style={styles.sheetInput}
                          placeholder="Landmark (Optional)"
                          placeholderTextColor="#94a3b8"
                          value={landmark}
                          onChangeText={setLandmark}
                          autoCorrect={false}
                          spellCheck={false}
                          returnKeyType="next"
                          onSubmitEditing={() => addrPincodeRef.current?.focus()}
                        />
                        <View style={styles.inputRow}>
                          <TextInput
                            ref={addrPincodeRef}
                            style={[styles.sheetInput, styles.halfRowInput]}
                            placeholder="PIN Code"
                            placeholderTextColor="#94a3b8"
                            keyboardType="numeric"
                            maxLength={6}
                            value={pincode}
                            onChangeText={(t) => setPincode(t.replace(/\D/g, '').slice(0, 6))}
                            autoCorrect={false}
                            spellCheck={false}
                            returnKeyType="next"
                            onSubmitEditing={() => addrCityRef.current?.focus()}
                          />
                          <TextInput
                            ref={addrCityRef}
                            style={[styles.sheetInput, styles.halfRowInput]}
                            placeholder="City"
                            placeholderTextColor="#94a3b8"
                            value={city}
                            onChangeText={setCity}
                            autoCorrect={false}
                            spellCheck={false}
                            autoCapitalize="words"
                            returnKeyType="done"
                            blurOnSubmit={true}
                            onSubmitEditing={() => Keyboard.dismiss()}
                          />
                        </View>
                      </View>

                      {/* Save to Profile Toggle */}
                      <TouchableOpacity
                        style={styles.consentRow}
                        onPress={() => setSaveToProfile(!saveToProfile)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.checkbox, saveToProfile && styles.checkboxActive]}>
                          {saveToProfile && <CikkaIcon name="Check" size={12} color="#ffffff" />}
                        </View>
                        <Text style={styles.consentText}>Save address to profile for future orders</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.sheetSaveBtn}
                        onPress={() => {
                          Keyboard.dismiss();
                          handleSaveAddress();
                        }}
                        activeOpacity={0.88}
                      >
                        <CikkaIcon name="CheckCircle" size={17} color="#ffffff" />
                        <Text style={styles.sheetSaveBtnText}>Save Delivery Address</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>

        {/* ── ADD CARD BOTTOM SHEET ── */}
        <Modal
          visible={cardSheetVisible}
          transparent
          animationType="none"
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
          onRequestClose={() => { if (!addCardSaving) closeCardSheet(); }}
        >
          <CikkaBlurBackdrop onPress={() => { if (!addCardSaving) closeCardSheet(); }} />
          <View style={styles.sheetModalContainer} pointerEvents="box-none">
            <Animated.View
              style={[
                styles.bottomSheet,
                {
                  paddingBottom: Math.max(Platform.OS === 'ios' ? 32 : 20, (insets?.bottom || 0) + 14),
                  transform: [
                    { translateY: cardSheetAnim },
                    { translateY: keyboardShiftAnim },
                  ],
                },
              ]}
            >
              {/* Solid white bottom skirt extending 800px below so no blur/gap shows when lifted */}
              <View style={styles.sheetBottomSkirt} pointerEvents="none" />
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.sheetTitle}>Add Card</Text>
                <TouchableOpacity
                  onPress={() => { if (!addCardSaving) closeCardSheet(); }}
                  activeOpacity={0.7}
                  disabled={addCardSaving}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{
                  maxHeight:
                    addrSheetKbHeight > 0
                      ? Math.max(200, SCREEN_HEIGHT - addrSheetKbHeight - (insets?.top || 44) - 90)
                      : maxModalContentHeight,
                }}
                contentContainerStyle={{ paddingBottom: addrSheetKbHeight > 0 ? 36 : 14 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces={false}
                overScrollMode="never"
              >
                <View style={styles.sheetForm}>
                  <Text style={styles.addCardFieldLabel}>SELECT BANK</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.bankChipsScroll}
                    keyboardShouldPersistTaps="handled"
                  >
                    {CIKKA_BANKS.map((bank) => {
                      const active = addCardBank.id === bank.id;
                      return (
                        <TouchableOpacity
                          key={bank.id}
                          style={[styles.bankChip, active && styles.bankChipActive]}
                          onPress={() => {
                            setAddCardBank(bank);
                            if (addCardError) setAddCardError('');
                          }}
                          activeOpacity={0.8}
                        >
                          <BankLogo name={bank.name} size={18} />
                          <Text style={[styles.bankChipText, active && styles.bankChipTextActive]}>
                            {bank.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  <Text style={styles.addCardFieldLabel}>16-DIGIT CARD NUMBER</Text>
                  <View style={styles.addCardLast4Row}>
                    <TextInput
                      style={styles.addCardLast4Input}
                      placeholder="4532 8910 2345 4820"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      maxLength={19}
                      value={addCardLast4}
                      onChangeText={(val) => {
                        const digits = val.replace(/\D/g, '').slice(0, 16);
                        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                        setAddCardLast4(formatted);
                        if (addCardError) setAddCardError('');
                        if (digits.length === 16) {
                          cardExpiryRef.current?.focus();
                        }
                      }}
                      returnKeyType="next"
                      onSubmitEditing={() => cardExpiryRef.current?.focus()}
                    />
                  </View>

                  <View style={styles.inputRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.addCardFieldLabel}>EXPIRY</Text>
                      <TextInput
                        ref={cardExpiryRef}
                        style={[styles.sheetInput, { marginTop: 6 }]}
                        placeholder="MM/YY"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        maxLength={5}
                        value={addCardExpiry}
                        onChangeText={(val) => {
                          const digits = val.replace(/\D/g, '').slice(0, 4);
                          const formatted =
                            digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}` : digits;
                          setAddCardExpiry(formatted);
                          if (addCardError) setAddCardError('');
                          if (digits.length === 4) {
                            cardCvvRef.current?.focus();
                          }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => cardCvvRef.current?.focus()}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.addCardFieldLabel}>CVV</Text>
                      <TextInput
                        ref={cardCvvRef}
                        style={[styles.sheetInput, { marginTop: 6 }]}
                        placeholder="123"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={4}
                        value={addCardCvv}
                        onChangeText={(val) => {
                          const digits = val.replace(/\D/g, '').slice(0, 4);
                          setAddCardCvv(digits);
                          if (addCardError) setAddCardError('');
                          if (digits.length === 3) {
                            cardHolderRef.current?.focus();
                          }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => cardHolderRef.current?.focus()}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={styles.addCardFieldLabel}>CARDHOLDER NAME</Text>
                    <TextInput
                      ref={cardHolderRef}
                      style={[styles.sheetInput, { marginTop: 6 }]}
                      placeholder="Name on card"
                      placeholderTextColor="#94a3b8"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      spellCheck={false}
                      value={addCardHolderName}
                      onChangeText={(val) => {
                        setAddCardHolderName(val.toUpperCase());
                        if (addCardError) setAddCardError('');
                      }}
                      returnKeyType="done"
                      onSubmitEditing={handleSaveNewCard}
                    />
                  </View>

                  {addCardError ? (
                    <Text style={[styles.errorText, { textAlign: 'left', marginBottom: 0 }]}>
                      {addCardError}
                    </Text>
                  ) : null}

                  <TouchableOpacity
                    style={styles.rzpSaveRow}
                    onPress={() => setCustomSaveCard((v) => !v)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.rzpCheck, customSaveCard && styles.rzpCheckActive]}>
                      {customSaveCard ? <Text style={styles.rzpCheckMark}>✓</Text> : null}
                    </View>
                    <Text style={styles.rzpSaveLabel}>Save card securely via Razorpay (RBI Tokenised)</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.sheetSaveBtn, addCardSaving && { opacity: 0.7 }]}
                    onPress={handleSaveNewCard}
                    disabled={addCardSaving}
                    activeOpacity={0.88}
                  >
                    {addCardSaving ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <Text style={styles.sheetSaveBtnText}>{customSaveCard ? 'Save & Use Card' : 'Use Card'}</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>

        {/* ── PRE-OTP CARD DETAILS CONFIRMATION POPUP MODAL ── */}
        <Modal
          visible={cardVerifyModalVisible}
          transparent
          animationType="none"
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
          onRequestClose={() => closeCardVerifyModal()}
        >
          <CikkaBlurBackdrop onPress={() => closeCardVerifyModal()} />
          <View style={styles.sheetModalContainer} pointerEvents="box-none">
            <Animated.View
              style={[
                styles.otpModalSheet,
                {
                  transform: [
                    { translateY: Animated.add(cardVerifySheetAnim, keyboardShiftAnim) },
                  ],
                },
              ]}
            >
              <View style={styles.sheetBottomSkirt} pointerEvents="none" />
              <View style={styles.sheetHandle} />

              <ScrollView
                style={{ maxHeight: maxModalContentHeight }}
                contentContainerStyle={{ paddingBottom: 24 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                overScrollMode="never"
              >
                <View style={styles.otpModalHeader}>
                  <View style={styles.otpAuthBadge}>
                    <BankLogo name={selectedCard.bankName || ''} size={32} />
                    <View>
                      <Text style={styles.otpAuthBadgeText}>
                        {selectedCard.bankName || 'Card'}{selectedCard.last ? ` •••• ${selectedCard.last}` : ''}
                      </Text>
                      <Text style={styles.otpSubBadgeText}>
                        {selectedCard.cardNetwork || 'CARD'} • Verify Card Details
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity onPress={() => closeCardVerifyModal()} activeOpacity={0.7} style={styles.otpCloseBtn}>
                    <Text style={styles.otpCloseBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.cardVerifyTitle}>Confirm Card Details</Text>
                <Text style={styles.cardVerifySubtitle}>
                  Enter your full 16-digit card number, expiry, and CVV to pay {formatRupees(finalTotal)}.
                </Text>

                <View style={styles.cardVerifyFieldGroup}>
                  <Text style={styles.cardVerifyLabel}>16-Digit Card Number</Text>
                  <View style={styles.cardVerifyNumberBox}>
                    {selectedCard.last && selectedCard.last.length === 4 ? (
                      <>
                        <View pointerEvents="none" style={styles.cardVerifySlotsRow}>
                          {[0, 1, 2].map((groupIdx) => {
                            const rawDigits = verifyCardNumber.replace(/\D/g, '').slice(0, 12);
                            return (
                              <View key={groupIdx} style={styles.cardVerifySlotGroup}>
                                {[0, 1, 2, 3].map((slotIdx) => {
                                  const pos = groupIdx * 4 + slotIdx;
                                  const ch = rawDigits[pos];
                                  const isActive = pos === rawDigits.length;
                                  return (
                                    <Text
                                      key={slotIdx}
                                      style={[
                                        styles.cardVerifySlotChar,
                                        !ch && styles.cardVerifySlotDot,
                                        isActive && styles.cardVerifySlotActive,
                                      ]}
                                    >
                                      {ch || '•'}
                                    </Text>
                                  );
                                })}
                              </View>
                            );
                          })}
                          <Text style={styles.cardVerifyFixedLast4}>{selectedCard.last}</Text>
                        </View>
                        <TextInput
                          style={styles.cardVerifyHiddenOverlayInput}
                          value={verifyCardNumber.replace(/\D/g, '').slice(0, 12)}
                          onChangeText={(txt) => {
                            const onlyDigits = txt.replace(/\D/g, '').slice(0, 12);
                            setVerifyCardNumber(formatCardFirst12Input(onlyDigits));
                            if (verifyCardError) setVerifyCardError('');
                          }}
                          keyboardType="number-pad"
                          maxLength={12}
                          caretHidden
                          returnKeyType="next"
                        />
                      </>
                    ) : (
                      <TextInput
                        style={[styles.cardVerifyNumberInput, { flex: 1 }]}
                        value={verifyCardNumber}
                        onChangeText={(txt) => {
                          setVerifyCardNumber(formatCardNumberInput(txt));
                          if (verifyCardError) setVerifyCardError('');
                        }}
                        placeholder="•••• •••• •••• ••••"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        maxLength={19}
                        returnKeyType="next"
                      />
                    )}
                  </View>
                </View>

                <View style={styles.cardVerifyRow}>
                  <View style={[styles.cardVerifyFieldGroup, { flex: 1 }]}>
                    <Text style={styles.cardVerifyLabel}>Expiry</Text>
                    <TextInput
                      style={styles.cardVerifyInput}
                      value={verifyCardExpiry}
                      onChangeText={(txt) => {
                        setVerifyCardExpiry(formatExpiryInput(txt));
                        if (verifyCardError) setVerifyCardError('');
                      }}
                      placeholder="MM/YY"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      maxLength={5}
                      returnKeyType="next"
                    />
                  </View>

                  <View style={[styles.cardVerifyFieldGroup, { flex: 1 }]}>
                    <Text style={styles.cardVerifyLabel}>CVV</Text>
                    <TextInput
                      ref={cardCvvRef}
                      style={[styles.sheetInput, { marginTop: 6 }]}
                      placeholder="123"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={4}
                      value={addCardCvv}
                      onChangeText={(val) => {
                        const digits = val.replace(/\D/g, '').slice(0, 4);
                        setAddCardCvv(digits);
                        if (addCardError) setAddCardError('');
                        if (digits.length === 3) {
                          cardHolderRef.current?.focus();
                        }
                      }}
                      returnKeyType="next"
                      onSubmitEditing={() => cardHolderRef.current?.focus()}
                    />
                  </View>
                </View>

                <View>
                  <Text style={styles.addCardFieldLabel}>CARDHOLDER NAME</Text>
                  <TextInput
                    ref={cardHolderRef}
                    style={[styles.sheetInput, { marginTop: 6 }]}
                    placeholder="Name on card"
                    placeholderTextColor="#94a3b8"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    spellCheck={false}
                    value={addCardHolderName}
                    onChangeText={(val) => {
                      setAddCardHolderName(val.toUpperCase());
                      if (addCardError) setAddCardError('');
                    }}
                    returnKeyType="done"
                    onSubmitEditing={handleSaveNewCard}
                  />
                </View>

                {addCardError ? (
                  <Text style={[styles.errorText, { textAlign: 'left', marginBottom: 0 }]}>
                    {addCardError}
                  </Text>
                ) : null}

                <TouchableOpacity
                  style={styles.rzpSaveRow}
                  onPress={() => setCustomSaveCard((v) => !v)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.rzpCheck, customSaveCard && styles.rzpCheckActive]}>
                    {customSaveCard ? <Text style={styles.rzpCheckMark}>✓</Text> : null}
                  </View>
                  <Text style={styles.rzpSaveLabel}>Save card securely via Razorpay (RBI Tokenised)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.sheetSaveBtn, addCardSaving && { opacity: 0.7 }]}
                  onPress={handleSaveNewCard}
                  disabled={addCardSaving}
                  activeOpacity={0.88}
                >
                  {addCardSaving ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text style={styles.sheetSaveBtnText}>{customSaveCard ? 'Save & Use Card' : 'Use Card'}</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>

            {!showNewAddressForm && (
              <Pressable
                style={({ pressed }) => [styles.addAddressToggleBtn, pressed && { opacity: 0.85 }]}
                onPress={() => setShowNewAddressForm(true)}
              >
                <CikkaIcon name="Plus" size={16} color="#ffffff" />
                <Text style={styles.addAddressToggleText}>Add New Delivery Address</Text>
              </Pressable>
            )}
          </Animated.View>
        </View>
      </Modal>

      {/* ── PRE-OTP CARD DETAILS CONFIRMATION POPUP MODAL ── */}
      <Modal
        visible={cardVerifyModalVisible}
        transparent
        animationType="none"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={() => closeCardVerifyModal()}
      >
        <CikkaBlurBackdrop onPress={() => closeCardVerifyModal()} />
        <View style={styles.sheetModalContainer} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.otpModalSheet,
              {
                transform: [
                  { translateY: Animated.add(cardVerifySheetAnim, keyboardShiftAnim) },
                ],
              },
            ]}
          >
            <View style={styles.sheetBottomSkirt} pointerEvents="none" />
            <View style={styles.sheetHandle} />

            <ScrollView
              style={{ maxHeight: maxModalContentHeight }}
              contentContainerStyle={{ paddingBottom: 24 }}
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}
              bounces={false}
              overScrollMode="never"
            >
              <View style={styles.otpModalHeader}>
                <View style={styles.otpAuthBadge}>
                  <BankLogo name={selectedCard.bankName || ''} size={32} />
                  <View>
                    <Text style={styles.otpAuthBadgeText}>
                      {selectedCard.bankName || 'Card'}{selectedCard.last ? ` •••• ${selectedCard.last}` : ''}
                    </Text>
                    <Text style={styles.otpSubBadgeText}>
                      {selectedCard.cardNetwork || 'CARD'} • Verify Card Details
                    </Text>
                  </View>
                </View>

                <TouchableOpacity onPress={() => closeCardVerifyModal()} activeOpacity={0.7} style={styles.otpCloseBtn}>
                  <Text style={styles.otpCloseBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.cardVerifyTitle}>Confirm Card Details</Text>
              <Text style={styles.cardVerifySubtitle}>
                Enter your full 16-digit card number, expiry, and CVV to pay {formatRupees(finalTotal)}.
              </Text>

              <View style={styles.cardVerifyFieldGroup}>
                <Text style={styles.cardVerifyLabel}>16-Digit Card Number</Text>
                <View style={styles.cardVerifyNumberBox}>
                  {selectedCard.last && selectedCard.last.length === 4 ? (
                    <>
                      <View pointerEvents="none" style={styles.cardVerifySlotsRow}>
                        {[0, 1, 2].map((groupIdx) => {
                          const rawDigits = verifyCardNumber.replace(/\D/g, '').slice(0, 12);
                          return (
                            <View key={groupIdx} style={styles.cardVerifySlotGroup}>
                              {[0, 1, 2, 3].map((slotIdx) => {
                                const pos = groupIdx * 4 + slotIdx;
                                const ch = rawDigits[pos];
                                const isActive = pos === rawDigits.length;
                                return (
                                  <Text
                                    key={slotIdx}
                                    style={[
                                      styles.cardVerifySlotChar,
                                      !ch && styles.cardVerifySlotDot,
                                      isActive && styles.cardVerifySlotActive,
                                    ]}
                                  >
                                    {ch || '•'}
                                  </Text>
                                );
                              })}
                            </View>
                          );
                        })}
                        <Text style={styles.cardVerifyFixedLast4}>{selectedCard.last}</Text>
                      </View>
                      <TextInput
                        style={styles.cardVerifyHiddenOverlayInput}
                        value={verifyCardNumber.replace(/\D/g, '').slice(0, 12)}
                        onChangeText={(txt) => {
                          const onlyDigits = txt.replace(/\D/g, '').slice(0, 12);
                          setVerifyCardNumber(formatCardFirst12Input(onlyDigits));
                          if (verifyCardError) setVerifyCardError('');
                        }}
                        keyboardType="number-pad"
                        maxLength={12}
                        caretHidden
                        returnKeyType="next"
                      />
                    </>
                  ) : (
                    <TextInput
                      style={[styles.cardVerifyNumberInput, { flex: 1 }]}
                      value={verifyCardNumber}
                      onChangeText={(txt) => {
                        setVerifyCardCvv(txt.replace(/\D/g, '').slice(0, selectedCard.cardNetwork === 'AMEX' ? 4 : 3));
                        if (verifyCardError) setVerifyCardError('');
                      }}
                      placeholder={selectedCard.cardNetwork === 'AMEX' ? '••••' : '•••'}
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      maxLength={selectedCard.cardNetwork === 'AMEX' ? 4 : 3}
                      secureTextEntry
                      returnKeyType="done"
                      onSubmitEditing={handleConfirmCardDetails}
                    />
                  )}
                </View>
              </View>

              <View style={styles.cardVerifyRow}>
                <View style={[styles.cardVerifyFieldGroup, { flex: 1 }]}>
                  <Text style={styles.cardVerifyLabel}>Expiry</Text>
                  <TextInput
                    style={styles.cardVerifyInput}
                    value={verifyCardExpiry}
                    onChangeText={(txt) => {
                      setVerifyCardExpiry(formatExpiryInput(txt));
                      if (verifyCardError) setVerifyCardError('');
                    }}
                    placeholder="MM/YY"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    maxLength={5}
                    returnKeyType="next"
                  />
                </View>

                <View style={[styles.cardVerifyFieldGroup, { flex: 1 }]}>
                  <Text style={styles.cardVerifyLabel}>CVV</Text>
                  <TextInput
                    style={styles.cardVerifyInput}
                    value={verifyCardCvv}
                    onChangeText={(txt) => {
                      setVerifyCardCvv(txt.replace(/\D/g, '').slice(0, selectedCard.cardNetwork === 'AMEX' ? 4 : 3));
                      if (verifyCardError) setVerifyCardError('');
                    }}
                    placeholder={selectedCard.cardNetwork === 'AMEX' ? '••••' : '•••'}
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    maxLength={selectedCard.cardNetwork === 'AMEX' ? 4 : 3}
                    secureTextEntry
                    returnKeyType="done"
                    onSubmitEditing={handleConfirmCardDetails}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.consentRow, { marginTop: 2, marginBottom: 10 }]}
                onPress={() => {
                  setVerifyCardConsent((prev) => !prev);
                  if (verifyCardError) setVerifyCardError('');
                }}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, verifyCardConsent && styles.checkboxActive]}>
                  {verifyCardConsent && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.consentText}>
                  Securely save this card for Cikka Mall purchases as per RBI guidelines
                </Text>
              </TouchableOpacity>

              {verifyCardError ? (
                <Text style={styles.cardVerifyErrorText}>{verifyCardError}</Text>
              ) : null}

              {(() => {
                const digitsLen = verifyCardNumber.replace(/\D/g, '').length;
                const hasFixedLast4 = Boolean(selectedCard.last && selectedCard.last.length === 4);
                const cardOk = hasFixedLast4 ? digitsLen === 12 : digitsLen === 16;
                const expMatch = verifyCardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
                const expMonth = expMatch ? parseInt(expMatch[1], 10) : 0;
                const expiryOk = Boolean(expMatch && expMonth >= 1 && expMonth <= 12);
                const cvvNeed = selectedCard.cardNetwork === 'AMEX' ? 4 : 3;
                const cvvOk = verifyCardCvv.replace(/\D/g, '').length === cvvNeed;
                const isCardVerifyReady = cardOk && expiryOk && cvvOk && verifyCardConsent;
                return (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={!isCardVerifyReady}
                    onPress={handleConfirmCardDetails}
                    style={[
                      styles.cardVerifyContinueBtn,
                      !isCardVerifyReady && { opacity: 0.4 },
                    ]}
                  >
                    <Text style={styles.cardVerifyContinueBtnText}>Continue</Text>
                  </TouchableOpacity>
                );
              })()}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* ── BANK 3D SECURE OTP POPUP MODAL (Brex Reference & Bank Authenticity) ── */}
      <Modal
        visible={otpModalVisible}
        transparent
        animationType="none"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={closeOtpModal}
      >
        <CikkaBlurBackdrop onPress={closeOtpModal} />
        <View style={styles.sheetModalContainer} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.otpModalSheet,
              {
                transform: [
                  { translateY: Animated.add(otpSheetAnim, keyboardShiftAnim) },
                ],
              },
            ]}
          >
            {/* Solid white bottom skirt extending 800px below so no blur/gap shows when lifted */}
            <View style={styles.sheetBottomSkirt} pointerEvents="none" />
            <View style={styles.sheetHandle} />

            <ScrollView
              style={{ maxHeight: maxModalContentHeight }}
              contentContainerStyle={{ paddingBottom: 24 }}
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}
              bounces={false}
              overScrollMode="never"
            >
              {/* Header with Bank Badge & Close Button */}
              <View style={styles.otpModalHeader}>
                <View style={styles.otpAuthBadge}>
                  <BankLogo name={transactionSession?.bank_name || selectedCard.bankName || ''} size={32} />
                  <View>
                    <Text style={styles.otpAuthBadgeText}>
                      {transactionSession?.bank_name || selectedCard.bankName || 'Bank'} NetSafe™
                    </Text>
                    <Text style={styles.otpSubBadgeText}>3D Secure 2.0 Challenge</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.consentRow, { marginTop: 2, marginBottom: 10 }]}
                  onPress={() => {
                    setVerifyCardConsent((prev) => !prev);
                    if (verifyCardError) setVerifyCardError('');
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, verifyCardConsent && styles.checkboxActive]}>
                    {verifyCardConsent && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.consentText}>
                    Securely save this card for Cikka Mall purchases as per RBI guidelines
                  </Text>
                </TouchableOpacity>

                {verifyCardError ? (
                  <Text style={styles.cardVerifyErrorText}>{verifyCardError}</Text>
                ) : null}

                {(() => {
                  const digitsLen = verifyCardNumber.replace(/\D/g, '').length;
                  const hasFixedLast4 = Boolean(selectedCard.last && selectedCard.last.length === 4);
                  const cardOk = hasFixedLast4 ? digitsLen === 12 : digitsLen === 16;
                  const expMatch = verifyCardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
                  const expMonth = expMatch ? parseInt(expMatch[1], 10) : 0;
                  const expiryOk = Boolean(expMatch && expMonth >= 1 && expMonth <= 12);
                  const cvvNeed = selectedCard.cardNetwork === 'AMEX' ? 4 : 3;
                  const cvvOk = verifyCardCvv.replace(/\D/g, '').length === cvvNeed;
                  const isCardVerifyReady = cardOk && expiryOk && cvvOk && verifyCardConsent;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      disabled={!isCardVerifyReady}
                      onPress={handleConfirmCardDetails}
                      style={[
                        styles.cardVerifyContinueBtn,
                        !isCardVerifyReady && { opacity: 0.4 },
                      ]}
                    >
                      <Text style={styles.cardVerifyContinueBtnText}>Continue</Text>
                    </TouchableOpacity>
                  );
                })()}
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>

        {/* ── BANK 3D SECURE OTP POPUP MODAL (Brex Reference & Bank Authenticity) ── */}
        <Modal
          visible={otpModalVisible}
          transparent
          animationType="none"
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
          onRequestClose={closeOtpModal}
        >
          <CikkaBlurBackdrop onPress={closeOtpModal} />
          <View style={styles.sheetModalContainer} pointerEvents="box-none">
            <Animated.View
              style={[
                styles.otpModalSheet,
                {
                  transform: [
                    { translateY: Animated.add(otpSheetAnim, keyboardShiftAnim) },
                  ],
                },
              ]}
            >
              {/* Solid white bottom skirt extending 800px below so no blur/gap shows when lifted */}
              <View style={styles.sheetBottomSkirt} pointerEvents="none" />
              <View style={styles.sheetHandle} />

              <ScrollView
                style={{ maxHeight: maxModalContentHeight }}
                contentContainerStyle={{ paddingBottom: 24 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                overScrollMode="never"
              >
                {/* Header with Bank Badge & Close Button */}
                <View style={styles.otpModalHeader}>
                  <View style={styles.otpAuthBadge}>
                    <BankLogo name={transactionSession?.bank_name || selectedCard.bankName || ''} size={32} />
                    <View>
                      <Text style={styles.otpAuthBadgeText}>
                        {transactionSession?.bank_name || selectedCard.bankName || 'Bank'} NetSafe™
                      </Text>
                      <Text style={styles.otpSubBadgeText}>3D Secure 2.0 Challenge</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={styles.rbiBadge}>
                      <View style={styles.rbiDot} />
                      <Text style={styles.rbiText}>RBI Verified</Text>
                    </View>
                    <TouchableOpacity onPress={closeOtpModal} activeOpacity={0.7} style={styles.otpCloseBtn}>
                      <Text style={styles.otpCloseBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Instruction Details */}
                <View style={styles.otpInfoWrap}>
                  <Text style={styles.otpMainTitle}>Enter Security OTP</Text>
                  <Text style={styles.otpSubtitle}>
                    OTP sent by {transactionSession?.bank_name || selectedCard.bankName || 'Bank'} to registered mobile ending in •••• {transactionSession?.phone_last4 || ''}
                  </Text>
                  <Text style={styles.otpPayingAmount}>
                    Paying {formatRupees(transactionSession?.amount ?? finalTotal)} on {transactionSession?.bank_name || selectedCard.bankName || 'Bank'} (•••• {transactionSession?.card_last4 || selectedCard.last || ''})
                  </Text>
                </View>

                {/* 6 OTP Boxes */}
                <View style={styles.otpBoxesRow}>
                  {otp.map((digit, idx) => (
                    <TextInput
                      key={idx}
                      ref={(ref) => {
                        otpInputs.current[idx] = ref;
                      }}
                      style={styles.otpInputBox}
                      keyboardType="numeric"
                      maxLength={1}
                      value={digit}
                      onChangeText={(t) => handleOtpChange(t, idx)}
                      onKeyPress={(e) => {
                        if (e.nativeEvent.key === 'Backspace' && !digit && idx > 0) {
                          otpInputs.current[idx - 1]?.focus();
                        }
                      }}
                      selectTextOnFocus
                      underlineColorAndroid="transparent"
                      autoFocus={idx === 0}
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

            {!showNewAddressForm && (
              <Pressable
                style={({ pressed }) => [styles.addAddressToggleBtn, pressed && { opacity: 0.85 }]}
                onPress={() => setShowNewAddressForm(true)}
              >
                <CikkaIcon name="Plus" size={16} color="#ffffff" />
                <Text style={styles.addAddressToggleText}>Add New Delivery Address</Text>
              </Pressable>
            )}
          </Animated.View>
        </View>
      </Modal>

                {/* Authorize Button */}
                <TouchableOpacity
                  style={[styles.authorizeBtn, paying && styles.placeOrderBtnDisabled]}
                  onPress={() => handleVerifyBankOtp()}
                  disabled={paying}
                  activeOpacity={0.88}
                >
                  {paying ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <>
                      <Text style={styles.authorizeBtnText}>
                        Authorize & Pay {formatRupees(transactionSession?.amount ?? finalTotal)}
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

        {/* Razorpay Custom Checkout (`razorpay.js`) Bridge for native Mall UI */}
        <RazorpayCustomBridge
          ref={customBridgeRef}
          keyId={rzpKeyId}
          customerId={customerId}
          verifyEndpoint="/payment/verify-payment"
          onMethodsReady={(methods) => setRzpMethods(methods)}
          onSuccess={(result) => {
            fetchSavedCards();
            handleCheckoutSuccess(result);
          }}
          onFailure={handleCheckoutFailure}
          onCancel={() => {
            setPaying(false);
            resetSlider();
          }}
        />

        {/* Fallback Standard Razorpay Checkout (when no Custom Checkout token/bridge is active) */}
        <RazorpayModal
          visible={!!checkoutOrder}
          order={checkoutOrder}
          productName=" "
          description={`Order Payment${deliveryOption === 'express' ? ' (Express Delivery)' : ''}`}
          userName={activeAddress?.name?.replace(/^.*·\s*/, '') || panName || ''}
          userEmail={userEmail}
          userPhone={activeAddress?.phone || welcomePhone || ''}
          preferCard={true}
          verifyEndpoint="/payment/verify-payment"
          verifyPayloadExtra={buildVerificationPayload()}
          onClose={() => {
            setCheckoutOrder(null);
            resetSlider();
          }}
          onSuccess={handleCheckoutSuccess}
          onFailure={handleCheckoutFailure}
        />
      </View>
    );
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#ffffff',
    },
    priceChangedBanner: {
      backgroundColor: '#fef3c7',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 10,
      gap: 2,
    },
    priceChangedTitle: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      color: '#92400e',
    },
    priceChangedText: {
      fontSize: 12,
      color: '#92400e',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: Platform.OS === 'ios' ? 54 : 44,
      paddingBottom: 14,
      backgroundColor: '#ffffff',
      borderBottomWidth: 1,
      borderBottomColor: '#f1f5f9',
    },
    circleHeaderBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: '#f1f5f9',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 17,
      fontFamily: 'Inter_700Bold',
      color: '#09090b',
      letterSpacing: -0.2,
    },
    scroll: {
      flex: 1,
      backgroundColor: '#ffffff',
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: Platform.OS === 'android' ? 240 : 200,
      gap: 16,
    },
    rewardsWalletBannerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 6,
      paddingHorizontal: 4,
    },
    rewardsWalletIconCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: '#F3E8FF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rewardsWalletBannerTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: '#6B21A8',
    },
    rewardsWalletBannerSub: {
      fontSize: 11.5,
      fontWeight: '600',
      color: '#7E22CE',
      lineHeight: 16,
    },
    card: {
      backgroundColor: '#ffffff',
      borderRadius: 20,
      padding: 16,
      borderWidth: 1,
      borderColor: '#e2e8f0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 1,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    cardSectionLabel: {
      fontSize: 11.5,
      fontFamily: 'Inter_800ExtraBold',
      color: '#64748b',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    selectCardHint: {
      fontSize: 11.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#7c3aed',
    },
    editBtn: {
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    editBtnText: {
      fontSize: 12,
      fontFamily: 'Inter_700Bold',
      color: '#7c3aed',
    },
    addrRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: '#f1f5f9',
    },
    homeIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: '#f1f5f9',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 2,
    },
    addrName: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      color: '#09090b',
      marginBottom: 2,
    },
    addrText: {
      fontSize: 11.5,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      lineHeight: 17,
    },
    addrPhone: {
      fontSize: 11,
      fontFamily: 'Inter_600SemiBold',
      color: '#475569',
      marginTop: 3,
    },
    noAddressCardBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: '#ffffff',
      borderWidth: 1,
      borderColor: '#e2e8f0',
    },
    addAddrIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: '#f1f5f9',
      alignItems: 'center',
      justifyContent: 'center',
    },
    noAddressTitle: {
      fontSize: 13,
      fontFamily: 'Inter_600SemiBold',
      color: '#0f172a',
    },
    noAddressSub: {
      fontSize: 11,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      marginTop: 2,
    },
    addAddrActionPill: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: '#0f172a',
    },
    addAddrActionText: {
      fontSize: 12,
      fontFamily: 'Inter_600SemiBold',
      color: '#ffffff',
    },
    speedSelectorGap: {
      gap: 12,
      marginTop: 14,
    },
    delOptionBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 16,
      paddingHorizontal: 16,
      borderRadius: 16,
    },
    delOptionActive: {
      borderWidth: 0,
      borderColor: 'transparent',
      backgroundColor: 'rgba(245, 243, 255, 0.75)',
    },
    delOptionInactive: {
      borderWidth: 1.2,
      borderColor: '#e2e8f0',
      backgroundColor: '#f8fafc',
    },
    delOptionActiveExpress: {
      borderWidth: 0,
      borderColor: 'transparent',
      backgroundColor: '#faf5ff',
    },
    delOptionInactiveExpress: {
      borderWidth: 1.5,
      borderColor: '#e9d5ff',
      backgroundColor: 'rgba(250, 245, 255, 0.4)',
    },
    delOptionTitle: {
      fontSize: 14,
      fontFamily: 'Inter_700Bold',
      color: '#09090b',
    },
    delOptionSub: {
      fontSize: 11.5,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      marginTop: 3,
    },
    freeBadge: {
      fontSize: 13,
      fontFamily: 'Inter_800ExtraBold',
      color: '#059669',
    },
    expressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      flexWrap: 'wrap',
    },
    expressTitle: {
      fontSize: 14.5,
      fontFamily: 'Inter_800ExtraBold',
      color: '#09090b',
    },
    expressBadge: {
      backgroundColor: '#7c3aed',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 12,
    },
    expressBadgeText: {
      fontSize: 9.5,
      fontFamily: 'Inter_900Black',
      color: '#ffffff',
      textTransform: 'uppercase',
    },
    expressSub: {
      fontSize: 11.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#475569',
      marginTop: 3,
    },
    expressPrice: {
      fontSize: 14.5,
      fontFamily: 'Inter_800ExtraBold',
      color: '#09090b',
    },
    cardsListGap: {
      gap: 10,
      marginBottom: 12,
    },
    cardItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      borderRadius: 12,
    },
    cardItemActive: {
      borderWidth: 1,
      borderColor: '#e2e8f0',
      backgroundColor: '#ffffff',
    },
    cardItemInactive: {
      borderWidth: 1,
      borderColor: '#e2e8f0',
      backgroundColor: '#ffffff',
    },
    cardItemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    bankLogoWrap: {
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    cardItemTextWrap: {
      justifyContent: 'center',
    },
    cardNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    networkBadgeWrap: {
      borderRadius: 4,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    visaBadgeText: {
      fontSize: 8.5,
      fontFamily: 'Inter_800ExtraBold',
      color: '#ffffff',
      fontStyle: 'italic',
      letterSpacing: 0.5,
    },
    rupayBadgeText: {
      fontSize: 8,
      fontFamily: 'Inter_800ExtraBold',
      color: '#34d399',
      letterSpacing: 0.3,
    },
    amexBadgeText: {
      fontSize: 8,
      fontFamily: 'Inter_800ExtraBold',
      color: '#ffffff',
      letterSpacing: 0.3,
    },
    cardItemName: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      color: '#09090b',
    },
    cardItemDue: {
      fontSize: 10.5,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      marginTop: 1,
    },
    emptyCardsWrap: {
      paddingVertical: 22,
      paddingHorizontal: 16,
      borderRadius: 14,
      backgroundColor: '#f8fafc',
      borderWidth: 1,
      borderColor: '#e2e8f0',
      borderStyle: 'dashed',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    emptyCardsTitle: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      color: '#334155',
    },
    emptyCardsSub: {
      fontSize: 11,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      textAlign: 'center',
    },
    bankChipsScroll: {
      gap: 8,
      paddingVertical: 2,
      marginBottom: 6,
    },
    bankChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: '#e2e8f0',
      backgroundColor: '#ffffff',
    },
    bankChipActive: {
      borderColor: 'transparent',
      backgroundColor: 'rgba(245, 243, 255, 0.8)',
    },
    bankChipText: {
      fontSize: 11.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#64748b',
    },
    bankChipTextActive: {
      color: '#7c3aed',
      fontFamily: 'Inter_700Bold',
    },
    radioCircle: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: '#cbd5e1',
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioCircleActive: {
      borderColor: 'transparent',
      backgroundColor: '#7c3aed',
    },
    radioDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: '#ffffff',
    },
    addCardBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 14,
      borderWidth: 1,
      borderStyle: 'solid',
      borderColor: '#27272a',
      backgroundColor: '#09090b',
      shadowColor: '#09090b',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.16,
      shadowRadius: 12,
      elevation: 4,
    },
    addCardText: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      letterSpacing: 0.2,
      color: '#ffffff',
    },
    retryQuoteText: {
      fontSize: 12,
      fontFamily: 'Inter_700Bold',
      color: '#7c3aed',
    },
    breakdownRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    breakdownLabel: {
      fontSize: 12.5,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
    },
    breakdownVal: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      color: '#09090b',
    },
    bottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderTopWidth: 1,
      borderTopColor: '#e2e8f0',
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: Platform.OS === 'ios' ? 28 : 18,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 8,
    },
    errorText: {
      color: '#ef4444',
      fontSize: 11.5,
      fontFamily: 'Inter_600SemiBold',
      textAlign: 'center',
      marginBottom: 8,
    },
    bottomBarContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    totalPayableLabel: {
      fontSize: 9.5,
      fontFamily: 'Inter_700Bold',
      color: '#94a3b8',
      letterSpacing: 0.8,
    },
    totalPayableVal: {
      fontSize: 19,
      fontFamily: 'Inter_900Black',
      color: '#09090b',
    },
    placeOrderBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 48,
      paddingHorizontal: 26,
      borderRadius: 14,
      backgroundColor: '#09090b',
    },
    placeOrderBtnDisabled: {
      opacity: 0.6,
    },
    placeOrderText: {
      fontSize: 13.5,
      fontFamily: 'Inter_800ExtraBold',
      color: '#ffffff',
    },

    /* ────────────────────────────────────────────── */
    /* ── 3D SECURE OTP STYLES (Matching User Pic) ── */
    /* ────────────────────────────────────────────── */
    otpScrollContent: {
      paddingHorizontal: 16,
      paddingTop: 24,
      paddingBottom: 40,
      alignItems: 'center',
    },
    otpCard: {
      width: '100%',
      maxWidth: 400,
      backgroundColor: '#ffffff',
      borderRadius: 28,
      padding: 24,
      borderWidth: 1,
      borderColor: '#f1f5f9',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 24,
      elevation: 8,
      gap: 16,
    },
    otpCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: '#f1f5f9',
      paddingBottom: 14,
    },
    otpAuthBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    otpAuthBadgeText: {
      fontSize: 13.5,
      fontFamily: 'Inter_900Black',
      color: '#09090b',
      letterSpacing: -0.2,
    },
    otpSubBadgeText: {
      fontSize: 10,
      fontFamily: 'Inter_600SemiBold',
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
      fontFamily: 'Inter_700Bold',
      color: '#475569',
    },
    otpInfoWrap: {
      alignItems: 'center',
      gap: 4,
      paddingTop: 4,
    },
    otpMainTitle: {
      fontSize: 19,
      fontFamily: 'Inter_900Black',
      color: '#09090b',
      letterSpacing: -0.3,
    },
    otpSubtitle: {
      fontSize: 12,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      marginTop: 2,
      textAlign: 'center',
      paddingHorizontal: 8,
    },
    otpPayingAmount: {
      fontSize: 12.5,
      fontFamily: 'Inter_700Bold',
      color: '#7c3aed',
      marginTop: 4,
    },
    otpBoxesRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
    },
    otpInputBox: {
      width: 44,
      height: 52,
      borderRadius: 14,
      borderWidth: 0,
      borderColor: 'transparent',
      backgroundColor: '#f1f5f9',
      textAlign: 'center',
      fontSize: 20,
      fontFamily: 'Inter_900Black',
      color: '#09090b',
    },
    otpHelperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    otpHelperLeft: {
      fontSize: 11.5,
      fontFamily: 'Inter_500Medium',
      color: '#94a3b8',
    },
    otpHelperRight: {
      fontSize: 11.5,
      fontFamily: 'Inter_700Bold',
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
      marginTop: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 4,
    },
    authorizeBtnText: {
      fontSize: 14,
      fontFamily: 'Inter_800ExtraBold',
      color: '#ffffff',
    },
    otpFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingTop: 6,
    },
    otpFooterNotice: {
      fontSize: 10,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      textAlign: 'center',
    },

    /* ────────────────────────────────────────────── */
    /* ── MODAL BOTTOM SHEETS ── */
    /* ────────────────────────────────────────────── */
    keyboardAvoidingWrap: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    sheetModalContainer: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    sheetBottomSkirt: {
      position: 'absolute',
      bottom: -SCREEN_HEIGHT,
      left: 0,
      right: 0,
      height: SCREEN_HEIGHT,
      backgroundColor: '#ffffff',
    },
    bottomSheet: {
      backgroundColor: '#ffffff',
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      paddingBottom: Platform.OS === 'ios' ? 32 : 18,
      paddingTop: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 20,
    },
    addrGradientSheet: {
      backgroundColor: '#F3F3F6',
      overflow: 'hidden',
      borderTopWidth: 1,
      borderTopColor: 'rgba(255, 255, 255, 0.65)',
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: '#cbd5e1',
      alignSelf: 'center',
      marginBottom: 10,
    },
    sheetHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    addrHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
      paddingRight: 8,
    },
    addrHeaderSubtitle: {
      fontSize: 11.5,
      fontFamily: 'Inter_500Medium',
      color: '#475569',
      marginTop: 1,
    },
    addrDonePillBtn: {
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 255, 255, 0.78)',
    },
    addrDonePillText: {
      fontSize: 12.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#0f172a',
    },
    sheetTitle: {
      fontSize: 17,
      fontFamily: 'Inter_800ExtraBold',
      color: '#09090b',
    },
    cancelText: {
      fontSize: 13,
      fontFamily: 'Inter_600SemiBold',
      color: '#64748b',
    },
    sheetForm: {
      gap: 8,
    },
    addrFormTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    addrBackToListPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: '#f3e8ff',
    },
    addrBackToListText: {
      fontSize: 12,
      color: '#7c3aed',
      fontFamily: 'Inter_600SemiBold',
    },
    addrSectionLabel: {
      fontSize: 10.5,
      fontFamily: 'Inter_700Bold',
      color: '#64748b',
      letterSpacing: 0.7,
      marginBottom: 2,
    },
    addrInputGroup: {
      gap: 9,
      width: '100%',
    },
    addrIconInputWrap: {
      height: 46,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(15, 23, 42, 0.08)',
      backgroundColor: 'rgba(255, 255, 255, 0.88)',
      paddingHorizontal: 13,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      width: '100%',
    },
    addrPhonePrefixPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor: '#e2e8f0',
    },
    addrPhonePrefixText: {
      fontSize: 12,
      fontFamily: 'Inter_700Bold',
      color: '#334155',
    },
    addrInnerInput: {
      flex: 1,
      minWidth: 0,
      height: '100%',
      fontSize: 13.5,
      fontFamily: 'Inter_500Medium',
      color: '#09090b',
      ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
    },
    sheetInput: {
      height: 46,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(15, 23, 42, 0.08)',
      backgroundColor: 'rgba(255, 255, 255, 0.88)',
      paddingHorizontal: 14,
      fontSize: 13.5,
      fontFamily: 'Inter_500Medium',
      color: '#09090b',
      ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
    },
    halfRowInput: {
      flex: 1,
      minWidth: 0,
    },
    addCardFieldLabel: {
      fontSize: 10.5,
      fontFamily: 'Inter_700Bold',
      color: '#64748b',
      letterSpacing: 0.6,
    },
    addCardLast4Row: {
      height: 48,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e2e8f0',
      backgroundColor: '#f8fafc',
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    addCardMaskDots: {
      fontSize: 13,
      fontFamily: 'Inter_600SemiBold',
      color: '#94a3b8',
      letterSpacing: 1.5,
    },
    addCardLast4Input: {
      flex: 1,
      height: 46,
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: '#09090b',
      letterSpacing: 1.2,
      backgroundColor: 'transparent',
      borderWidth: 0,
      ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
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
      marginTop: 6,
      marginBottom: 4,
      paddingHorizontal: 2,
    },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: '#cbd5e1',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#ffffff',
    },
    checkboxActive: {
      borderColor: '#7c3aed',
      backgroundColor: '#7c3aed',
    },
    checkmark: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '700',
    },
    consentText: {
      fontSize: 12,
      fontFamily: 'Inter_500Medium',
      color: '#334155',
      flex: 1,
    },
    sheetSaveBtn: {
      height: 50,
      borderRadius: 14,
      backgroundColor: '#09090b',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 6,
      shadowColor: '#09090b',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.16,
      shadowRadius: 12,
      elevation: 4,
    },
    sheetSaveBtnText: {
      fontSize: 14.5,
      fontFamily: 'Inter_700Bold',
      color: '#ffffff',
    },
    addressItemBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 14,
      borderWidth: 1,
      gap: 10,
    },
    addressItemBoxActive: {
      borderColor: '#7c3aed',
      backgroundColor: '#faf5ff',
    },
    addressItemBoxInactive: {
      borderColor: '#e2e8f0',
      backgroundColor: '#f8fafc',
    },
    addrListIconWrap: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: '#e2e8f0',
      alignItems: 'center',
      justifyContent: 'center',
    },
    addrListIconWrapActive: {
      backgroundColor: '#f3e8ff',
    },
    addrItemName: {
      fontSize: 13.5,
      fontFamily: 'Inter_700Bold',
      color: '#09090b',
      marginBottom: 2,
    },
    addrItemText: {
      fontSize: 12,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      lineHeight: 17,
    },
    addAddressToggleBtn: {
      height: 48,
      borderRadius: 14,
      backgroundColor: '#09090b',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginBottom: 8,
    },
    addAddressToggleText: {
      fontSize: 13.5,
      fontFamily: 'Inter_700Bold',
      color: '#ffffff',
    },
    newAddrHeading: {
      fontSize: 14,
      fontFamily: 'Inter_800ExtraBold',
      color: '#09090b',
    },

    /* ────────────────────────────────────────────── */
    /* ── BREX-STYLE SLIDER & OTP POPUP STYLES ── */
    /* ────────────────────────────────────────────── */
    sliderHeaderRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sliderTotalLabel: {
      fontSize: 11.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#64748b',
      marginBottom: 1,
    },
    sliderTotalAmount: {
      fontSize: 22,
      fontFamily: 'Inter_900Black',
      color: '#09090b',
      letterSpacing: -0.5,
    },
    sliderCardPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 20,
      backgroundColor: '#f1f5f9',
      maxWidth: 180,
    },
    sliderCardPillText: {
      fontSize: 11.5,
      fontFamily: 'Inter_700Bold',
      color: '#334155',
    },
    sliderTrack: {
      height: 58,
      borderRadius: 29,
      backgroundColor: '#5d45fd',
      padding: 5,
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
      shadowColor: '#5d45fd',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.28,
      shadowRadius: 10,
      elevation: 6,
    },
    sliderTrackLocked: {
      opacity: 0.45,
    },
    sliderLabelWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sliderLabelText: {
      color: '#ffffff',
      fontSize: 14.5,
      fontFamily: 'Inter_700Bold',
      letterSpacing: 0.2,
      opacity: 0.95,
    },
    sliderThumb: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: '#ffffff',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.22,
      shadowRadius: 5,
      elevation: 5,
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
    otpModalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: '#f1f5f9',
      paddingBottom: 14,
      marginBottom: 14,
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
    cardVerifyTitle: {
      fontSize: 18,
      fontFamily: 'Inter_900Black',
      color: '#09090b',
      letterSpacing: -0.3,
      marginBottom: 4,
    },
    cardVerifySubtitle: {
      fontSize: 12.5,
      fontFamily: 'Inter_500Medium',
      color: '#64748b',
      lineHeight: 18,
      marginBottom: 16,
    },
    cardVerifyFieldGroup: {
      marginBottom: 12,
    },
    cardVerifyLabel: {
      fontSize: 11.5,
      fontFamily: 'Inter_700Bold',
      color: '#334155',
      marginBottom: 6,
    },
    cardVerifyInput: {
      height: 48,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: '#e2e8f0',
      backgroundColor: '#f8fafc',
      paddingHorizontal: 14,
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: '#09090b',
      letterSpacing: 0.8,
      ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
    },
    cardVerifyNumberBox: {
      height: 48,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: '#e2e8f0',
      backgroundColor: '#f8fafc',
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    cardVerifySlotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    cardVerifySlotGroup: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    cardVerifySlotChar: {
      width: 11,
      textAlign: 'center',
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: '#09090b',
    },
    cardVerifySlotDot: {
      color: '#94a3b8',
    },
    cardVerifySlotActive: {
      color: '#7c3aed',
    },
    cardVerifyHiddenOverlayInput: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      opacity: 0.01,
      color: 'transparent',
      backgroundColor: 'transparent',
    },
    cardVerifyNumberInput: {
      flexGrow: 0,
      flexShrink: 1,
      height: 46,
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: '#09090b',
      letterSpacing: 0.8,
      backgroundColor: 'transparent',
      borderWidth: 0,
      paddingHorizontal: 0,
      ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
    },
    cardVerifyFixedLast4: {
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: '#09090b',
      letterSpacing: 0.8,
    },
    cardVerifyRow: {
      flexDirection: 'row',
      gap: 12,
    },
    cardVerifyErrorText: {
      fontSize: 12,
      fontFamily: 'Inter_600SemiBold',
      color: '#dc2626',
      marginBottom: 10,
    },
    cardVerifyContinueBtn: {
      height: 50,
      borderRadius: 14,
      backgroundColor: '#000000',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    cardVerifyContinueBtnText: {
      fontSize: 15,
      fontFamily: 'Inter_800ExtraBold',
      color: '#ffffff',
    },
    rewardRevealContainer: {
      paddingHorizontal: 18,
      backgroundColor: '#F5F6F8',
    },
    rewardRevealTopBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 44,
      marginBottom: 8,
    },
    rewardRevealBackBtn: {
      width: 36,
      height: 36,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    rewardRevealHeaderTitle: {
      fontSize: 18,
      fontFamily: 'Inter_700Bold',
      color: '#111827',
    },
    rewardRevealScrollContent: {
      flexGrow: 1,
      justifyContent: 'space-between',
      paddingTop: 10,
      paddingBottom: 12,
    },
    rewardRevealStatusBanner: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      backgroundColor: 'rgba(255, 255, 255, 0.72)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.9)',
      marginBottom: 18,
    },
    rewardRevealStatusDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: '#22C55E',
    },
    rewardRevealStatusBannerText: {
      fontSize: 12,
      fontFamily: 'Inter_600SemiBold',
      color: '#1E293B',
    },
    rewardRevealDualHero: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginTop: 22,
      paddingVertical: 22,
      paddingHorizontal: 8,
      gap: 16,
    },
    rewardRevealHeroCol: {
      flex: 1,
      alignItems: 'center',
    },
    rewardRevealHeroMediaStage: {
      width: 128,
      height: 100,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    rewardRevealBalanceLabel: {
      fontSize: 13.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#475569',
      letterSpacing: 0.1,
      marginBottom: 4,
    },
    rewardRevealBalanceValue: {
      fontSize: 30,
      fontFamily: 'Inter_900Black',
      color: '#0F172A',
      letterSpacing: -0.8,
    },
    rewardRevealHeroCoinWrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    rewardRevealMainCard: {
      paddingHorizontal: 4,
      paddingVertical: 10,
      marginBottom: 18,
    },
    tierCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 22,
      marginBottom: 24,
    },
    tierPointsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    tierPointsText: {
      fontSize: 30,
      fontFamily: 'Inter_900Black',
      color: '#6D28D9',
      letterSpacing: -0.8,
    },
    tierSubLabel: {
      fontSize: 15.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#374151',
      marginBottom: 4,
    },
    tierInfoCircle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: '#9CA3AF',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    tierInfoText: {
      fontSize: 12,
      fontFamily: 'Inter_700Bold',
      color: '#6B7280',
    },
    tierProgressSection: {
      marginBottom: 16,
    },
    tierTrack: {
      height: 26,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: 'rgba(15, 23, 42, 0.14)',
      backgroundColor: 'rgba(255, 255, 255, 0.35)',
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 3,
      position: 'relative',
    },
    tierFillPill: {
      height: 20,
      borderRadius: 10,
      backgroundColor: '#111111',
      paddingHorizontal: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    tierFillDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: '#FFFFFF',
    },
    tierFillText: {
      fontSize: 11,
      fontFamily: 'Inter_700Bold',
      color: '#FFFFFF',
    },
    tierMidDot: {
      position: 'absolute',
      left: '50%',
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: '#111111',
    },
    tierEndDot: {
      position: 'absolute',
      right: '14%',
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: '#111111',
    },
    tierLabelsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      marginTop: 6,
    },
    tierMilestoneCol: {
      alignItems: 'center',
    },
    tierTickLine: {
      width: 1,
      height: 6,
      borderLeftWidth: 1,
      borderStyle: 'dashed',
      borderColor: '#4B5563',
      marginBottom: 2,
    },
    tierMilestoneLabel: {
      fontSize: 10,
      fontFamily: 'Inter_700Bold',
      color: '#1F2937',
      letterSpacing: 0.6,
    },
    tierSummaryBox: {
      backgroundColor: 'rgba(255, 255, 255, 0.94)',
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 4,
      marginBottom: 14,
    },
    tierSummaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
    },
    tierSummaryLeft: {
      fontSize: 13.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#1F2937',
    },
    tierSummaryRight: {
      fontSize: 13.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#374151',
    },
    tierSummaryDivider: {
      height: 1,
      backgroundColor: '#F1F5F9',
    },
    rewardRevealContinueBtn: {
      width: '100%',
      height: 56,
      borderRadius: 999,
      backgroundColor: '#111827',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 24,
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
      elevation: 4,
    },
    rewardRevealContinueBtnText: {
      fontSize: 16,
      fontFamily: 'Inter_700Bold',
      color: '#ffffff',
      letterSpacing: 0.1,
    },
    rewardRevealSecondaryCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.92)',
      borderRadius: 24,
      padding: 20,
      marginTop: 28,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.95)',
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.06,
      shadowRadius: 18,
      elevation: 3,
    },
    rewardRevealSectionHeading: {
      fontSize: 16,
      fontFamily: 'Inter_800ExtraBold',
      color: '#0F172A',
      marginBottom: 16,
      letterSpacing: -0.2,
    },
    rewardRevealListRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingBottom: 14,
    },
    rewardRevealListDivider: {
      height: 1,
      backgroundColor: '#F1F5F9',
    },
    rewardRevealListIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rewardRevealListTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    rewardRevealListTitle: {
      fontSize: 14,
      fontFamily: 'Inter_700Bold',
      color: '#111827',
    },
    rewardRevealListInlineVal: {
      fontSize: 13,
      fontFamily: 'Inter_700Bold',
      color: '#111827',
    },
    rewardRevealListSub: {
      fontSize: 11.5,
      fontFamily: 'Inter_500Medium',
      color: '#6B7280',
      marginTop: 2,
    },
    rewardRevealStatusPill: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: '#EAF7EC',
    },
    rewardRevealStatusPillText: {
      fontSize: 12.5,
      fontFamily: 'Inter_700Bold',
      color: '#3D9943',
    },
    rewardRevealStatusPillActive: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: '#59B95E',
    },
    rewardRevealStatusPillActiveText: {
      fontSize: 12.5,
      fontFamily: 'Inter_700Bold',
      color: '#FFFFFF',
    },
    rzpTabRow: {
      flexDirection: 'row',
      gap: 8,
      paddingBottom: 12,
    },
    rzpTabPill: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: '#f3f4f6',
      borderWidth: 1,
      borderColor: '#e5e7eb',
    },
    rzpTabPillActive: {
      backgroundColor: '#f5f3ff',
      borderColor: '#7c3aed',
    },
    rzpTabText: {
      fontSize: 12,
      fontFamily: 'Inter_600SemiBold',
      color: '#4b5563',
    },
    rzpTabTextActive: {
      color: '#6d28d9',
    },
    rzpFormWrap: {
      gap: 10,
      marginTop: 4,
    },
    rzpRowGap: {
      flexDirection: 'row',
      gap: 10,
    },
    rzpInput: {
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e5e7eb',
      backgroundColor: '#f9fafb',
      paddingHorizontal: 12,
      fontSize: 13.5,
      fontFamily: 'Inter_500Medium',
      color: '#111827',
    },
    rzpSaveRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 2,
    },
    rzpCheck: {
      width: 18,
      height: 18,
      borderRadius: 5,
      borderWidth: 1.5,
      borderColor: '#9ca3af',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rzpCheckActive: {
      backgroundColor: '#7c3aed',
      borderColor: '#7c3aed',
    },
    rzpCheckMark: {
      color: '#ffffff',
      fontSize: 11,
      fontFamily: 'Inter_700Bold',
    },
    rzpSaveLabel: {
      fontSize: 12,
      fontFamily: 'Inter_500Medium',
      color: '#4b5563',
      flex: 1,
    },
    upiAppsGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 4,
    },
    upiAppCard: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      paddingHorizontal: 4,
      borderRadius: 12,
      backgroundColor: '#ffffff',
      gap: 6,
    },
    upiAppCardActive: {
      backgroundColor: '#f3e8ff',
    },
    upiAppIconBox: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    upiAppIconBoxBrand: {
      width: 56,
      height: 34,
      borderRadius: 0,
    },
    upiAppLabel: {
      fontSize: 11,
      fontFamily: 'Inter_600SemiBold',
      color: '#374151',
    },
    upiAppLabelActive: {
      color: '#6d28d9',
      fontFamily: 'Inter_700Bold',
    },
    rzpChipGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 4,
    },
    rzpChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: '#f3f4f6',
      borderWidth: 1,
      borderColor: '#e5e7eb',
    },
    rzpChipActive: {
      backgroundColor: '#f5f3ff',
      borderColor: '#7c3aed',
    },
    rzpChipText: {
      fontSize: 12.5,
      fontFamily: 'Inter_600SemiBold',
      color: '#374151',
    },
    rzpChipTextActive: {
      color: '#6d28d9',
    },
  });
