import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import Svg, { Path, Rect, Circle, Line, Polyline } from 'react-native-svg';
import { apiRequest, isApiError } from '@/api/client';
import { RazorpayModal, PrecreatedRazorpayOrder } from '@/components/RazorpayModal';
import {
  compactSnapshot,
  describePaymentError,
  MallOrderSnapshot,
  PAYMENT_CONFIRMING_MESSAGE,
  verifyPaymentWithRetry,
} from '@/services/razorpayCheckout';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearCart as clearCartHelper } from '@/utils/cartHelper';
import { useCart } from '@/context/CartContext';
import { useCards, AppCardItem } from '@/context/CardContext';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAddress } from '@/context/AddressContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface MallCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// ── Official Authentic Bank Logos (High-Res Asset Maps + Pixel-Perfect Vectors) ──
const BANK_PNG_MAP: Record<string, any> = {
  hdfc: require('../../assets/images/banks/hdfc.png'),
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
  amex: require('../../assets/images/banks/amex.png'),
  canara: require('../../assets/images/banks/canara.png'),
  union: require('../../assets/images/banks/union.png'),
  pnb: require('../../assets/images/banks/pnb.png'),
  boi: require('../../assets/images/banks/boi.png'),
  hsbc: require('../../assets/images/banks/hsbc.png'),
  scb: require('../../assets/images/banks/scb.png'),
  au: require('../../assets/images/banks/au.png'),
  sib: require('../../assets/images/banks/sib.png'),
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
  id: string;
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

  // Razorpay Checkout for saved-card payments (production: card OTP happens inside Checkout)
  const [checkoutOrder, setCheckoutOrder] = useState<PrecreatedRazorpayOrder | null>(null);
  const [checkoutCardLabel, setCheckoutCardLabel] = useState('');

  // Bank 3D Secure OTP Modal State
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const otpSheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  // Slider State (Brex-Style "Slide to Pay")
  const [sliderTrackWidth, setSliderTrackWidth] = useState(0);
  const slideX = useRef(new Animated.Value(0)).current;

  // 6-digit OTP state with default auto-fill "482910" for instantaneous testing
  const [otp, setOtp] = useState(['4', '8', '2', '9', '1', '0']);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const [resendTimer, setResendTimer] = useState(24);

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

  // Dynamic user cards synced from Cikka Pay CardContext
  const { addCard: addCardToContext } = useCards();
  const { clearCart: clearCartContext } = useCart();

  // Dynamic authenticated user profile (NSDL PAN verified name & Welcome screen phone)
  const { user } = useAuth();
  const { refreshWallet } = useWallet();
  const panName = user?.name || '';
  const welcomePhone = user?.phone || '';
  const userEmail = user?.email || 'customer@cikka.club';

  // ── DYNAMIC ADDRESSES STATE ──
  const { addresses: contextAddresses, saveAddress: contextSaveAddress } = useAddress();
  const [addressesList, setAddressesList] = useState<AddressItem[]>([]);

  useEffect(() => {
    if (contextAddresses && contextAddresses.length > 0) {
      const mapped: AddressItem[] = contextAddresses.map((a) => ({
        id: a.id,
        name: `${a.tagLabel || a.tag || 'Home'} · ${a.name || panName || 'User'}`,
        fullAddr: a.fullAddr || `${a.flatNo ? a.flatNo + ', ' : ''}${a.street || ''}${a.city ? ', ' + a.city : ''}${a.pincode ? ' – ' + a.pincode : ''}`,
        flatNo: a.flatNo || a.houseNo,
        street: a.street,
        landmark: a.landmark,
        pincode: a.pincode || '',
        city: a.city || '',
        phone: a.phone || welcomePhone || '',
        isDefault: a.isDefault,
      }));
      setAddressesList(mapped);
    }
  }, [contextAddresses, panName, welcomePhone]);
  const [selectedAddressIdx, setSelectedAddressIdx] = useState<number>(0);
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const addressSheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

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
      setAddrFormName((prev) => (!prev || prev.toLowerCase().includes('sujal') ? panName : prev));
      setNewCardHolder((prev) => (!prev || prev.toLowerCase().includes('sujal') ? panName : prev));
    }
    if (welcomePhone) {
      setAddrFormPhone((prev) => (!prev || prev === '9876543210' || prev === '9876549812' ? welcomePhone : prev));
    }
  }, [panName, welcomePhone]);

  // ── TOKENIZED CREDIT CARDS STATE ──
  const [cardsList, setCardsList] = useState<CardItem[]>([
    {
      id: 'crd_hdfc_token_01',
      name: 'HDFC Bank Regalia',
      bankName: 'HDFC Bank',
      last: '4821',
      cardNetwork: 'VISA',
      dueText: 'Due in 4 days',
    },
    {
      id: 'crd_icici_token_02',
      name: 'ICICI Bank Sapphiro',
      bankName: 'ICICI Bank',
      last: '9012',
      cardNetwork: 'MASTERCARD',
      dueText: 'Due in 12 days',
    },
    {
      id: 'crd_axis_token_03',
      name: 'Axis Bank Magnus',
      bankName: 'Axis Bank',
      last: '3341',
      cardNetwork: 'VISA',
      dueText: 'Due in 18 days',
    },
  ]);
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(0);

  // Add Card Sheet State
  const [cardSheetVisible, setCardSheetVisible] = useState(false);
  const cardSheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;
  const [cardSheetKeyboardHeight, setCardSheetKeyboardHeight] = useState(0);
  const [newCardBank, setNewCardBank] = useState('HDFC Bank');
  const [newCardHolder, setNewCardHolder] = useState(panName);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [saveCardConsent, setSaveCardConsent] = useState(true);

  // Delivery address input refs
  const addrPhoneRef = useRef<TextInput>(null);
  const addrFlatRef = useRef<TextInput>(null);
  const addrStreetRef = useRef<TextInput>(null);
  const addrLandmarkRef = useRef<TextInput>(null);
  const addrPincodeRef = useRef<TextInput>(null);
  const addrCityRef = useRef<TextInput>(null);

  // Add card input refs
  const cardHolderRef = useRef<TextInput>(null);
  const cardNumberRef = useRef<TextInput>(null);
  const cardExpiryRef = useRef<TextInput>(null);
  const cardCvvRef = useRef<TextInput>(null);

  // Extract items list
  const itemsList = React.useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data.items)) return data.items;
    if (typeof data.items === 'string') {
      try {
        const parsed = JSON.parse(data.items);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    if (Array.isArray(data.cartItems)) {
      return data.cartItems.map((ci: any) => ({
        id: ci.product?.id || ci.productId || ci.id,
        productId: ci.product?.id || ci.productId || ci.id,
        sellerId: ci.product?.sellerId || ci.sellerId,
        name: ci.product?.title || ci.product?.name || ci.name,
        price: ci.product?.price || ci.price,
        qty: ci.qty || 1,
        image: ci.product?.image || ci.image,
      }));
    }
    if (typeof data.cartItems === 'string') {
      try {
        const parsed = JSON.parse(data.cartItems);
        if (Array.isArray(parsed)) {
          return parsed.map((ci: any) => ({
            id: ci.product?.id || ci.productId || ci.id,
            productId: ci.product?.id || ci.productId || ci.id,
            sellerId: ci.product?.sellerId || ci.sellerId,
            name: ci.product?.title || ci.product?.name || ci.name,
            price: ci.product?.price || ci.price,
            qty: ci.qty || 1,
            image: ci.product?.image || ci.image,
          }));
        }
      } catch {}
    }
    if (data.product) {
      return [{
        id: data.product.id,
        productId: data.product.id,
        sellerId: data.product.sellerId,
        name: data.product.title || data.product.name,
        price: data.product.price,
        qty: 1,
      }];
    }
    if (data.name) return [data];
    return [];
  }, [data]);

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

  // Pricing calculations
  const rawSubtotal = data?.subtotal || data?.grandTotal || 24999;
  const originalCredit = exchangeContext ? Number(exchangeContext.originalOrderPrice || 0) : 0;
  const exchangeDifference = exchangeContext ? rawSubtotal - originalCredit : 0;
  const ciPointsDiscount = data?.ciPointsDiscount || 0;
  const cashbackDiscount = data?.cashbackDiscount || (ciPointsDiscount > 0 ? ciPointsDiscount : 0);
  const deliveryFee = deliveryOption === 'express' ? 50 : 0;

  // Final amount to pay by card
  const payableBase = exchangeContext ? Math.max(0, exchangeDifference) : rawSubtotal;
  const finalTotal = Math.max(0, payableBase - (cashbackDiscount || ciPointsDiscount) + deliveryFee);
  const refundDue = exchangeContext && exchangeDifference < 0 ? Math.abs(exchangeDifference) : 0;
  const subtotal = rawSubtotal;

  // Active selected address (genuine user address or null if none saved)
  const activeAddress: AddressItem | null =
    addressesList.length > 0
      ? addressesList[selectedAddressIdx] || addressesList[0]
      : null;

  const currentPincode = activeAddress?.pincode || '';

  // ── 1. Fetch Dynamic User Addresses from Backend ──
  useEffect(() => {
    let isMounted = true;
    const fetchAddresses = async () => {
      try {
        const queryParam = welcomePhone ? `?phone=${encodeURIComponent(welcomePhone)}` : '';
        const res = await apiRequest<{
          success: boolean;
          addresses?: any[];
          address?: any;
        }>(`/user/address${queryParam}`);

        if (isMounted && res.success && res.addresses && res.addresses.length > 0) {
          const mapped: AddressItem[] = res.addresses.map((a: any) => ({
            id: a.id,
            name: `${a.type || 'Home'} · ${a.name || panName || 'User'}`,
            fullAddr: `${a.flatNo ? a.flatNo + ', ' : ''}${a.street || ''}${a.city ? ', ' + a.city : ''}${a.pincode ? ' – ' + a.pincode : ''}`,
            flatNo: a.flatNo,
            street: a.street,
            landmark: a.landmark,
            pincode: a.pincode || '',
            city: a.city || '',
            phone: a.phone || welcomePhone || '',
            isDefault: a.isDefault,
          }));
          setAddressesList(mapped);
          return;
        }
      } catch (err: any) {
        console.warn(`[Addresses Fetch Notice] ${err.message}`);
      }

      // Fallback: Check local storage
      try {
        const localSaved = await AsyncStorage.getItem('@cikka_saved_user_address');
        if (localSaved && isMounted) {
          const parsed = JSON.parse(localSaved);
          // Purge any stale mock Sujal addresses
          if (parsed?.name && parsed.name.toLowerCase().includes('sujal')) {
            await AsyncStorage.removeItem('@cikka_saved_user_address');
          } else if (parsed && parsed.fullAddr) {
            setAddressesList([
              {
                name: parsed.name
                  ? parsed.name.startsWith('Home')
                    ? parsed.name
                    : `Home · ${parsed.name}`
                  : `Home · ${panName || 'User'}`,
                fullAddr: parsed.fullAddr,
                flatNo: parsed.flatNo,
                street: parsed.street,
                landmark: parsed.landmark,
                pincode: parsed.pincode || '',
                city: parsed.city || '',
                phone: parsed.phone || welcomePhone || '',
                isDefault: true,
              },
            ]);
            return;
          }
        }
      } catch {}

      // If no genuine address found, start empty so user can add their actual address
      if (isMounted) {
        setAddressesList([]);
      }
    };

    fetchAddresses();
    return () => {
      isMounted = false;
    };
  }, [welcomePhone, panName]);

  // ── 2. Fetch Tokenized Cards from Backend (RBI CoF compliant) ──
  useEffect(() => {
    let isMounted = true;
    const fetchSavedCards = async () => {
      try {
        setLoadingCards(true);
        const res = await apiRequest<{
          success: boolean;
          cards?: any[];
        }>('/cards/saved');

        if (isMounted && res.success && res.cards && res.cards.length > 0) {
          const mapped: CardItem[] = res.cards.map((c: any) => ({
            id: c.id,
            razorpayTokenId: c.tokenId || c.razorpayTokenId,
            name: `${c.bankName} Credit Card`,
            bankName: c.bankName,
            last: c.last4 || '4242',
            cardNetwork: c.cardNetwork || 'VISA',
            dueText: 'Securely Saved Card',
            cardHolderName: c.cardholderName || c.cardHolderName,
            expiryMonth: c.expiryMonth,
            expiryYear: c.expiryYear,
          }));
          setCardsList(mapped);
        }
      } catch (err: any) {
        // 401 when signed out: /cards/* now requires sign-in, so just keep the local list.
        console.warn(`[Cards Fetch Notice] ${describeCardError(err, err?.message || 'Could not load cards')}`);
      } finally {
        if (isMounted) setLoadingCards(false);
      }
    };

    fetchSavedCards();
    return () => {
      isMounted = false;
    };
  }, []);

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
      if (kh <= 0) return;
      const bottomInset = Platform.OS === 'ios' ? 24 : 10;
      const targetShift = -Math.max(0, kh - bottomInset);
      setCardSheetKeyboardHeight(kh);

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
      setCardSheetKeyboardHeight(0);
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
      if (cardSheetVisible) {
        closeCardSheet();
        return true;
      }
      if (addressSheetVisible) {
        closeAddressSheet();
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
  }, [cardSheetVisible, addressSheetVisible, otpModalVisible]);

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
    Animated.spring(addressSheetAnim, {
      toValue: 0,
      damping: 24,
      mass: 0.85,
      stiffness: 200,
      useNativeDriver: true,
    }).start();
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

  // Add / Save Address to Backend & Local State
  const handleSaveAddress = async () => {
    if (!flatNo && !street && !pincode) {
      closeAddressSheet();
      return;
    }

    const resolvedName = addrFormName.trim() || panName || 'User';
    const resolvedPhone = addrFormPhone.trim() || welcomePhone || '';
    const fullAddrStr = `${flatNo ? flatNo + ', ' : ''}${street}${city ? ', ' + city : ''}${pincode ? ' – ' + pincode : ''}`;
    const newAddrObj: AddressItem = {
      name: `Home · ${resolvedName}`,
      fullAddr: fullAddrStr,
      flatNo,
      street,
      landmark,
      pincode: pincode.trim(),
      city: city.trim(),
      phone: resolvedPhone,
      isDefault: true,
    };

    try {
      if (saveToProfile) {
        contextSaveAddress({
          name: resolvedName,
          flatNo,
          houseNo: flatNo,
          street,
          landmark,
          pincode: pincode.trim(),
          city: city.trim(),
          phone: resolvedPhone,
          tag: 'HOME',
          isDefault: true,
        }).catch(() => {});
        await apiRequest('/user/address', {
          method: 'POST',
          body: JSON.stringify({
            name: resolvedName,
            flatNo,
            street,
            landmark,
            pincode: pincode.trim(),
            city: city.trim(),
            phone: resolvedPhone,
            isDefault: true,
          }),
        });
      }
    } catch (err: any) {
      console.warn(`[Address Post Notice]: ${err.message}`);
    }

    AsyncStorage.setItem('@cikka_saved_user_address', JSON.stringify(newAddrObj)).catch(() => {});

    setAddressesList((prev) => [newAddrObj, ...prev]);
    setSelectedAddressIdx(0);
    closeAddressSheet();
  };

  // Card Sheet Animation Controls
  const openCardSheet = () => {
    Keyboard.dismiss();
    keyboardShiftAnim.stopAnimation();
    keyboardShiftAnim.setValue(0);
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
    Animated.spring(slideX, {
      toValue: 0,
      friction: 6,
      tension: 80,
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

  // Save Card & Tokenize via Backend TokenHQ API
  // Only card metadata is sent (bank, network, last 4, expiry): never the full card number or CVV.
  // The card itself is entered and authenticated inside Razorpay Checkout at payment time.
  const handleSaveCard = async () => {
    if (cardNumber.length < 4) {
      closeCardSheet();
      return;
    }

    const cleanCard = cardNumber.replace(/\s+/g, '');
    const last4 = cleanCard.slice(-4);
    const expParts = expiry.split('/');
    const expMonth = expParts[0] || '12';
    const expYear = expParts[1] ? (expParts[1].length === 2 ? `20${expParts[1]}` : expParts[1]) : '2028';
    const cardNetwork = /^3[47]/.test(cleanCard)
      ? 'AMEX'
      : /^4/.test(cleanCard)
      ? 'VISA'
      : /^(5[1-5]|2[2-7])/.test(cleanCard)
      ? 'MASTERCARD'
      : /^(60|65|8[12])/.test(cleanCard)
      ? 'RUPAY'
      : 'VISA';
    const bankName = newCardBank || 'HDFC Bank';

    try {
      const res = await apiRequest<{
        success: boolean;
        card?: any;
        error?: string;
      }>('/cards/save', {
        method: 'POST',
        body: JSON.stringify({
          bankName,
          cardNetwork,
          cardType: 'credit',
          last4,
          cardholderName: newCardHolder || panName || 'Cardholder',
          expiryMonth: expMonth,
          expiryYear: expYear,
          isDefault: cardsList.length === 0,
        }),
      });

      if (res.success && res.card) {
        const newCard: CardItem = {
          id: res.card.id,
          razorpayTokenId: res.card.tokenId || res.card.razorpayTokenId,
          name: `${res.card.bankName} Credit Card`,
          bankName: res.card.bankName,
          last: res.card.last4,
          cardNetwork: res.card.cardNetwork,
          dueText: 'Secure Credit Card',
        };
        setCardsList((prev) => [newCard, ...prev]);
        setSelectedCardIdx(0);
        setErrorMsg('');
        addCardToContext?.({
          name: res.card.bankName,
          bankName: res.card.bankName,
          last4: res.card.last4,
          expiry: `${expMonth}/${expYear}`,
          cardholder: newCardHolder || panName || 'Cardholder',
          dueText: 'Due in 30 days',
        }).catch?.(() => {});
      } else {
        setErrorMsg(res.error || 'Could not save this card. Please try again.');
      }
    } catch (err: any) {
      console.warn(`[Card Save Notice] ${err.message}`);
      setErrorMsg(describeCardError(err, 'Could not save this card. Please try again.'));
    }

    closeCardSheet();
  };

  // Cart line items sent to the backend (snapshot for webhook fulfilment + verify fallback)
  const buildItemsPayload = () =>
    itemsList.length > 0
      ? itemsList
      : [
          {
            id: 'PRD-CURATED-1',
            name: data?.product?.name || data?.name || 'Cikka Mall Curated Luxury Item',
            price: finalTotal,
            qty: 1,
            originPincode: '122008',
          },
        ];

  const carrierLabel = deliveryOption === 'express' ? '36-Hr Priority Air Express' : 'Delhivery 3PL Express';

  // Cart + shipping snapshot (backend MALL_SNAPSHOT_FIELDS) recorded with the Razorpay order
  const buildMallSnapshot = (): MallOrderSnapshot =>
    compactSnapshot({
      items: buildItemsPayload(),
      customer_name: activeAddress?.name || panName || 'Customer',
      customer_email: userEmail,
      customer_phone: activeAddress?.phone || welcomePhone || '',
      delivery_address: activeAddress?.fullAddr || '',
      pincode: currentPincode || '',
      city: activeAddress?.city || '',
      delivery_option: deliveryOption,
      is_express: deliveryOption === 'express',
      carrier_name: carrierLabel,
    });

  /** Submit the exchange for the original order. Returns an error message, or null on success. */
  const submitExchange = async (reason: string): Promise<string | null> => {
    const originalOrderId = exchangeContext?.originalOrderId;
    const originalOrderNumber = exchangeContext?.originalOrderNumber;
    if (!originalOrderId && !originalOrderNumber) {
      return 'We could not find the original order for this exchange.';
    }
    const selectedItem = itemsList[0] || {};
    try {
      await apiRequest('/returns/exchange', {
        method: 'POST',
        body: JSON.stringify({
          ...(originalOrderId ? { orderId: originalOrderId } : { orderNumber: originalOrderNumber }),
          newProductId: selectedItem.id || 'PRD-CURATED-1',
          reason,
        }),
      });
      return null;
    } catch (err) {
      console.warn('[Exchange API Warning]:', err);
      return describeReturnError(err);
    }
  };

  /** A confirmed Mall payment: clear the cart, file the exchange if any, and show the order. */
  const completeMallOrder = async (
    res: any,
    fallback: { payment_id: string; order_id: string },
    paymentMethod: string
  ) => {
    clearCartHelper().catch(() => {});
    try { clearCartContext(); } catch (e) {}

    if (exchangeContext) {
      const exchangeError = await submitExchange('Customer initiated upgrade exchange via Cikka Mall');
      if (exchangeError) {
        Alert.alert(
          'Exchange not filed',
          `Your payment went through and your new order is placed, but the exchange for your original order could not be filed: ${exchangeError} Please contact support.`
        );
      }
    }

    refreshWallet().catch(() => {});

    const firstOrder = Array.isArray(res?.processed_orders) ? res.processed_orders[0] : null;
    onNavigate?.('mall-order-placed', {
      step: 'order-placed',
      total: `₹${finalTotal.toLocaleString('en-IN')}`,
      paymentId: res?.payment_id || fallback.payment_id,
      orderId: firstOrder?.order_number || res?.order_id || fallback.order_id,
      carrier: carrierLabel,
      paymentMethod,
      ciPointsEarned: res?.ci_points_earned,
      cashbackEarned: res?.cashback_earned,
      orderProcessing: Boolean(res?.processing),
    });
  };

  // ── 3. Click "Pay with Added Card" -> Call Backend Card Payment ──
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

    // If this is an exchange order with zero payable balance (even swap or refund), execute directly
    if (finalTotal === 0 && exchangeContext) {
      setPaying(true);
      const exchangeError = await submitExchange('Customer initiated exchange replacement via Cikka Mall');
      if (exchangeError) {
        setErrorMsg(exchangeError);
        setPaying(false);
        resetSlider();
        return;
      }

      clearCartHelper().catch(() => {});
      try { clearCartContext(); } catch (e) {}
      onNavigate?.('mall-order-placed', {
        step: 'order-placed',
        total: refundDue > 0 ? `Instant Refund: ₹${refundDue.toLocaleString('en-IN')}` : '₹0 (Even Exchange)',
        paymentId: 'EXCHANGE_AUTO_PROCESSED',
        orderId: exchangeContext.originalOrderId || exchangeContext.originalOrderNumber,
        carrier: 'Shipway Automated Reverse + Forward Dispatch',
        paymentMethod: 'Exchange Credit Applied',
      });
      return;
    }

    setPaying(true);

    const selectedCard = cardsList[selectedCardIdx] || cardsList[0];
    if (!selectedCard) {
      setErrorMsg('Please select a credit card to proceed.');
      setPaying(false);
      resetSlider();
      return;
    }

    try {
      // POST /api/payment/pay-with-card creates the Razorpay order (with the cart snapshot).
      // Production answers requires_checkout: the card OTP happens inside Razorpay Checkout.
      // Stub/dev mode answers requires_otp with a simulated 3DS session.
      // `amount` is in rupees; amount_in_paise is sent too so the backend never has to round.
      const res = await apiRequest<{
        success: boolean;
        requires_otp: boolean;
        requires_checkout?: boolean;
        order_id: string;
        payment_id: string | null;
        key_id?: string;
        currency?: string;
        bank_name: string;
        card_network: string;
        card_last4: string;
        phone_last4: string;
        amount: number;
        amount_in_paise?: number;
        message?: string;
      }>('/payment/pay-with-card', {
        method: 'POST',
        body: JSON.stringify({
          card_id: selectedCard.id,
          token_id: selectedCard.razorpayTokenId,
          amount: finalTotal,
          amount_in_paise: Math.round(finalTotal * 100),
          ...buildMallSnapshot(),
        }),
      });

      const bankName = res.bank_name || selectedCard.bankName || 'HDFC Bank';
      const cardLast4 = res.card_last4 || selectedCard.last || '';

      if (res.success && res.requires_checkout && res.order_id && res.key_id) {
        setCheckoutCardLabel(`${bankName} Credit Card${cardLast4 ? ` (•••• ${cardLast4})` : ''}`);
        setCheckoutOrder({
          order_id: res.order_id,
          key_id: res.key_id,
          amount: res.amount_in_paise ?? Math.round((res.amount || finalTotal) * 100),
          currency: res.currency || 'INR',
        });
      } else if (res.success && res.requires_otp && res.payment_id) {
        setTransactionSession({
          order_id: res.order_id,
          payment_id: res.payment_id,
          bank_name: bankName,
          card_network: res.card_network || selectedCard.cardNetwork || 'VISA',
          card_last4: cardLast4 || '4821',
          phone_last4: res.phone_last4 || (welcomePhone ? welcomePhone.slice(-4) : '9812'),
          amount: res.amount || finalTotal,
        });
        setOtp(['4', '8', '2', '9', '1', '0']);
        setResendTimer(24);
        openOtpModal();
      } else {
        setErrorMsg('Unable to initiate card authentication. Please retry.');
        resetSlider();
      }
    } catch (err: any) {
      console.error('[Card Payment Initiation Error]:', err.message);
      setErrorMsg(describePaymentError(err, 'Payment initiation failed. Please check network connection.'));
      resetSlider();
    } finally {
      setPaying(false);
    }
  };

  // Razorpay Checkout result for a saved-card payment (already verified by RazorpayModal)
  const handleCheckoutSuccess = (result: { payment_id: string; order_id: string; message: string; rawResponse?: any }) => {
    const label = checkoutCardLabel || 'Card via Razorpay';
    setCheckoutOrder(null);
    setInfoMsg('');
    completeMallOrder(result.rawResponse, { payment_id: result.payment_id, order_id: result.order_id }, label);
  };

  const handleCheckoutFailure = (message: string) => {
    setCheckoutOrder(null);
    setInfoMsg('');
    resetSlider();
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
          ...buildMallSnapshot(),
        },
        { onProcessing: () => setInfoMsg(PAYMENT_CONFIRMING_MESSAGE) }
      );

      if (res.success && res.verified) {
        closeOtpModal();
        setInfoMsg('');
        await completeMallOrder(
          res,
          { payment_id: transactionSession.payment_id, order_id: transactionSession.order_id },
          `${transactionSession.bank_name} Credit Card (•••• ${transactionSession.card_last4})`
        );
      } else {
        setErrorMsg('Bank 3DS OTP verification failed. Please check the code and retry.');
      }
    } catch (err: any) {
      console.error('[OTP Verification Error]:', err.message);
      setInfoMsg('');
      setErrorMsg(describePaymentError(err, 'OTP authentication failed. Please verify with your issuing bank.'));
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

  const safeCardIdx = selectedCardIdx < cardsList.length ? selectedCardIdx : 0;
  const selectedCard = cardsList[safeCardIdx] || cardsList[0] || {
    name: 'HDFC Bank Regalia',
    bankName: 'HDFC Bank',
    last: '4821',
    cardNetwork: 'VISA',
  };

  // Slider gesture threshold: 48 thumb + 10 padding = 58
  const maxDrag = Math.max(0, sliderTrackWidth - 58);
  const maxDragRef = useRef(0);
  maxDragRef.current = maxDrag;

  const initiatePaymentRef = useRef(handleInitiateCardPayment);
  initiatePaymentRef.current = handleInitiateCardPayment;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !paying,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 3 && !paying,
        onPanResponderMove: (_, gesture) => {
          const limit = maxDragRef.current;
          if (limit <= 0) return;
          const newX = Math.max(0, Math.min(limit, gesture.dx));
          slideX.setValue(newX);
        },
        onPanResponderRelease: (_, gesture) => {
          const limit = maxDragRef.current;
          if (limit <= 0) return;
          if (gesture.dx >= limit * 0.72) {
            Animated.timing(slideX, {
              toValue: limit,
              duration: 120,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start(() => {
              initiatePaymentRef.current();
            });
          } else {
            Animated.spring(slideX, {
              toValue: 0,
              friction: 6,
              tension: 80,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [paying]
  );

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
                  <Text style={styles.addrPhone}>Contact: +91 {activeAddress.phone || welcomePhone}</Text>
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
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="12" y1="5" x2="12" y2="19" />
                  <Line x1="5" y1="12" x2="19" y2="12" />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.noAddressTitle}>Add Delivery Address</Text>
                <Text style={styles.noAddressSub}>
                  {panName ? `Deliver to ${panName}` : 'Add your home or office address to proceed'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* 2. Select Payment Method (Tokenized Credit Cards Only) */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>PAY VIA SAVED CREDIT CARD</Text>
            <View style={styles.cofBadge}>
              <Text style={styles.cofBadgeText}>RBI CoF Compliant</Text>
            </View>
          </View>

          {loadingCards ? (
            <ActivityIndicator size="small" color="#7c3aed" style={{ marginVertical: 12 }} />
          ) : cardsList.length === 0 ? (
            <View style={styles.emptyCardsWrap}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="2" y="5" width="20" height="14" rx="2" />
                <Line x1="2" y1="10" x2="22" y2="10" />
              </Svg>
              <Text style={styles.emptyCardsTitle}>No cards saved in Cikka Pay</Text>
              <Text style={styles.emptyCardsSub}>Add a credit card below to proceed with payment</Text>
            </View>
          ) : (
            <View style={styles.cardsListGap}>
              {cardsList.map((c, idx) => {
                const isSel = idx === safeCardIdx;
                return (
                  <TouchableOpacity
                    key={c.id || idx}
                    style={[
                      styles.cardItem,
                      isSel ? styles.cardItemActive : styles.cardItemInactive,
                    ]}
                    onPress={() => setSelectedCardIdx(idx)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.cardItemLeft}>
                      <BankLogo name={c.bankName || c.name} size={36} />
                      <View style={styles.cardItemTextWrap}>
                        <View style={styles.cardNameRow}>
                          <Text style={styles.cardItemName}>
                            {c.bankName || c.name} •••• {c.last}
                          </Text>
                          <NetworkBadge network={c.cardNetwork || (c as any).network} />
                        </View>
                        <Text style={styles.cardItemDue}>
                          {c.cardNetwork} • {c.dueText || 'Secure Card'}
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

          {/* Add New Card Button */}
          <TouchableOpacity style={styles.addCardBtn} onPress={openCardSheet} activeOpacity={0.8}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="12" y1="5" x2="12" y2="19" />
              <Line x1="5" y1="12" x2="19" y2="12" />
            </Svg>
            <Text style={styles.addCardText}>Add New Credit Card</Text>
          </TouchableOpacity>
        </View>

        {/* 3. Payment Breakdown Summary */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>ORDER BREAKDOWN</Text>

          {exchangeContext ? (
            <>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Replacement Item Price</Text>
                <Text style={styles.breakdownVal}>₹{rawSubtotal.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: '#4f46e5', fontWeight: '600' }]}>
                  Original Order Credit (#{exchangeContext.originalOrderId.slice(-6).toUpperCase()})
                </Text>
                <Text style={[styles.breakdownVal, { color: '#4f46e5', fontWeight: '700' }]}>
                  -₹{originalCredit.toLocaleString('en-IN')}
                </Text>
              </View>
              {refundDue > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={[styles.breakdownLabel, { color: '#059669', fontWeight: '700' }]}>
                    Instant Refund Due to Source
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#059669', fontWeight: '800' }]}>
                    ₹{refundDue.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Subtotal</Text>
              <Text style={styles.breakdownVal}>₹{subtotal.toLocaleString('en-IN')}</Text>
            </View>
          )}

          {ciPointsDiscount > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>CI Points Discount (20%)</Text>
              <Text style={[styles.breakdownVal, { color: '#059669' }]}>
                -₹{ciPointsDiscount.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>
              Delivery Fees {deliveryOption === 'express' ? '(Express 36-Hr)' : '(Standard)'}
            </Text>
            <Text style={[styles.breakdownVal, { color: deliveryFee > 0 ? '#09090b' : '#059669' }]}>
              {deliveryFee > 0 ? `+₹${deliveryFee}` : 'FREE'}
            </Text>
          </View>

          <View style={styles.dividerLine} />

          <View style={styles.breakdownRowGrand}>
            <Text style={styles.grandLabel}>
              {exchangeContext && finalTotal === 0 ? 'Total Due to Pay' : 'Total Payable Amount'}
            </Text>
            <Text style={styles.grandVal}>₹{finalTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </ScrollView>

      {/* ── FIXED BOTTOM ACTION BAR WITH SLIDE TO PAY (RESPONSIVE TO ANDROID NAV BAR) ── */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 12, Platform.OS === 'android' ? 36 : 22) }]}>
        {errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : null}
        {infoMsg && !errorMsg ? (
          <Text style={[styles.errorText, { color: '#A78BFA' }]}>{infoMsg}</Text>
        ) : null}

        {/* Total Summary Row & Card Pill */}
        <View style={styles.sliderHeaderRow}>
          <View>
            <Text style={styles.sliderTotalLabel}>Total</Text>
            <Text style={styles.sliderTotalAmount}>₹{finalTotal.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.sliderCardPill}>
            <BankLogo name={selectedCard.bankName || selectedCard.name} size={16} />
            <Text style={styles.sliderCardPillText} numberOfLines={1}>
              {selectedCard.bankName || selectedCard.name} •••• {selectedCard.last}
            </Text>
          </View>
        </View>

        {/* Sliding Track (Brex-Style "Slide to pay with card") */}
        <View
          style={styles.sliderTrack}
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
              {exchangeContext && finalTotal === 0
                ? 'Slide to confirm exchange'
                : 'Slide to pay with card'}
            </Text>
          </Animated.View>

          {/* Sliding Knob (Thumb) */}
          <Animated.View
            style={[
              styles.sliderThumb,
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
        animationType="fade"
        statusBarTranslucent={true}
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop onPress={closeAddressSheet} />
        <View style={styles.sheetModalContainer} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.bottomSheet,
              {
                transform: [
                  { translateY: addressSheetAnim },
                  { translateY: keyboardShiftAnim },
                ],
              },
            ]}
          >
          {/* Solid white bottom skirt extending 800px below so no blur/gap shows when lifted */}
          <View style={styles.sheetBottomSkirt} pointerEvents="none" />
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Delivery Addresses</Text>
            <TouchableOpacity onPress={closeAddressSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Done</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: maxModalContentHeight }}
            contentContainerStyle={{ paddingBottom: 14 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
          >
            <View>
                {/* List Saved Addresses */}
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
                    <Text style={styles.newAddrHeading}>New Address Details</Text>
                    <TextInput
                      style={styles.sheetInput}
                      placeholder={panName ? `Full Name (${panName})` : "Full Name (as on ID / PAN)"}
                      placeholderTextColor="#94a3b8"
                      value={addrFormName}
                      onChangeText={setAddrFormName}
                      autoCorrect={false}
                      spellCheck={false}
                      autoCapitalize="words"
                      returnKeyType="next"
                      onSubmitEditing={() => addrPhoneRef.current?.focus()}
                    />
                    <TextInput
                      ref={addrPhoneRef}
                      style={styles.sheetInput}
                      placeholder={welcomePhone ? `Mobile (+91 ${welcomePhone})` : "Mobile Phone Number"}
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
                    <TextInput
                      ref={addrFlatRef}
                      style={styles.sheetInput}
                      placeholder="House/Flat No., Building Name"
                      placeholderTextColor="#94a3b8"
                      value={flatNo}
                      onChangeText={setFlatNo}
                      autoCorrect={false}
                      spellCheck={false}
                      returnKeyType="next"
                      onSubmitEditing={() => addrStreetRef.current?.focus()}
                    />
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
                        style={[styles.sheetInput, { flex: 1 }]}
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
                        style={[styles.sheetInput, { flex: 1 }]}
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

                    <TouchableOpacity
                      style={styles.sheetSaveBtn}
                      onPress={() => {
                        Keyboard.dismiss();
                        handleSaveAddress();
                      }}
                      activeOpacity={0.88}
                    >
                      <Text style={styles.sheetSaveBtnText}>Save Delivery Address</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
          </ScrollView>
        </Animated.View>
        </View>
      </Modal>

      {/* ── ADD CARD BOTTOM SHEET (Tokenization Compliant) ── */}
      <Modal
        visible={cardSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent={true}
        onRequestClose={closeCardSheet}
      >
        <CikkaBlurBackdrop onPress={closeCardSheet} />
        <View style={styles.sheetModalContainer} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.bottomSheet,
              {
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
            <Text style={styles.sheetTitle}>Add New Credit Card</Text>
            <TouchableOpacity onPress={closeCardSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: cardSheetKeyboardHeight > 0
                ? Math.max(200, maxModalContentHeight - cardSheetKeyboardHeight)
                : maxModalContentHeight }}
            contentContainerStyle={{ paddingBottom: cardSheetKeyboardHeight > 0 ? 16 : 12 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
          >
            <View style={styles.sheetForm}>
                {/* Quick Bank Chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bankChipsScroll}>
                  {[
                    { name: 'HDFC Bank', code: 'HDFC' },
                    { name: 'ICICI Bank', code: 'ICICI' },
                    { name: 'Axis Bank', code: 'AXIS' },
                    { name: 'SBI Card', code: 'SBI' },
                    { name: 'Kotak Bank', code: 'KOTAK' },
                    { name: 'IndusInd Bank', code: 'INDUS' },
                    { name: 'YES Bank', code: 'YES' },
                    { name: 'Other', code: 'OTHER' },
                  ].map((b) => {
                    const isChipSel = newCardBank.toLowerCase().includes(b.code.toLowerCase());
                    return (
                      <TouchableOpacity
                        key={b.name}
                        style={[styles.bankChip, isChipSel && styles.bankChipActive]}
                        onPress={() => setNewCardBank(b.name)}
                        activeOpacity={0.8}
                      >
                        <BankLogo name={b.name} size={18} />
                        <Text style={[styles.bankChipText, isChipSel && styles.bankChipTextActive]}>
                          {b.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <TextInput
                  style={styles.sheetInput}
                  placeholder="Bank Name (e.g. HDFC, ICICI, Axis, SBI)"
                  placeholderTextColor="#94a3b8"
                  value={newCardBank}
                  onChangeText={setNewCardBank}
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="next"
                  onSubmitEditing={() => cardHolderRef.current?.focus()}
                />
                <TextInput
                  ref={cardHolderRef}
                  style={styles.sheetInput}
                  placeholder="Name on Card"
                  placeholderTextColor="#94a3b8"
                  value={newCardHolder}
                  onChangeText={setNewCardHolder}
                  autoCorrect={false}
                  spellCheck={false}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => cardNumberRef.current?.focus()}
                />
                <TextInput
                  ref={cardNumberRef}
                  style={[styles.sheetInput, { letterSpacing: 2 }]}
                  placeholder="Card Number (16 Digits)"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  maxLength={19}
                  value={cardNumber}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/\D/g, '').slice(0, 16);
                    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
                    setCardNumber(formatted);
                  }}
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="next"
                  onSubmitEditing={() => cardExpiryRef.current?.focus()}
                />
                <View style={styles.inputRow}>
                  <TextInput
                    ref={cardExpiryRef}
                    style={[styles.sheetInput, { flex: 1 }]}
                    placeholder="MM/YY"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    maxLength={5}
                    value={expiry}
                    onChangeText={(text) => {
                      const cleaned = text.replace(/\D/g, '').slice(0, 4);
                      if (cleaned.length >= 3) {
                        setExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2)}`);
                      } else {
                        setExpiry(cleaned);
                      }
                    }}
                    autoCorrect={false}
                    spellCheck={false}
                    returnKeyType="next"
                    onSubmitEditing={() => cardCvvRef.current?.focus()}
                  />
                  <TextInput
                    ref={cardCvvRef}
                    style={[styles.sheetInput, { flex: 1 }]}
                    placeholder="CVV"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                    value={cvv}
                    onChangeText={(text) => setCvv(text.replace(/\D/g, '').slice(0, 4))}
                    autoCorrect={false}
                    spellCheck={false}
                    returnKeyType="done"
                    blurOnSubmit={true}
                    onSubmitEditing={() => Keyboard.dismiss()}
                  />
                </View>

                {/* RBI CoF Tokenization Consent */}
                <TouchableOpacity
                  style={styles.consentRow}
                  onPress={() => setSaveCardConsent(!saveCardConsent)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, saveCardConsent && styles.checkboxActive]}>
                    {saveCardConsent && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.consentText}>
                    Save card securely as per RBI guidelines
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sheetSaveBtn}
                  onPress={() => {
                    Keyboard.dismiss();
                    handleSaveCard();
                  }}
                  activeOpacity={0.88}
                >
                  <Text style={styles.sheetSaveBtnText}>Save Card</Text>
                </TouchableOpacity>
              </View>
          </ScrollView>
        </Animated.View>
        </View>
      </Modal>

      {/* ── BANK 3D SECURE OTP POPUP MODAL (Brex Reference & Bank Authenticity) ── */}
      <Modal
        visible={otpModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent={true}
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
                <BankLogo name={transactionSession?.bank_name || selectedCard.bankName || 'HDFC Bank'} size={32} />
                <View>
                  <Text style={styles.otpAuthBadgeText}>
                    {transactionSession?.bank_name || selectedCard.bankName || 'HDFC Bank'} NetSafe™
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
                OTP sent by {transactionSession?.bank_name || selectedCard.bankName || 'Bank'} to registered mobile ending in •••• {transactionSession?.phone_last4 || '9812'}
              </Text>
              <Text style={styles.otpPayingAmount}>
                Paying ₹{finalTotal.toLocaleString('en-IN')} on {transactionSession?.bank_name || selectedCard.bankName || 'Bank'} (•••• {transactionSession?.card_last4 || selectedCard.last || '4821'})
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

            {/* Inline Error Message */}
            {errorMsg ? (
              <Text style={[styles.errorText, { marginVertical: 6 }]}>{errorMsg}</Text>
            ) : null}
            {infoMsg && !errorMsg ? (
              <Text style={[styles.errorText, { marginVertical: 6, color: '#A78BFA' }]}>{infoMsg}</Text>
            ) : null}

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
                    Authorize & Pay ₹{finalTotal.toLocaleString('en-IN')}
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

      {/* Razorpay Checkout for saved-card payments: the card OTP/3DS happens inside Checkout */}
      <RazorpayModal
        visible={!!checkoutOrder}
        order={checkoutOrder}
        amount={finalTotal}
        productName="Cikka Mall"
        description={`Order Payment${deliveryOption === 'express' ? ' (Express Delivery)' : ''}`}
        userName={activeAddress?.name || panName || ''}
        userEmail={userEmail}
        userPhone={activeAddress?.phone || welcomePhone || ''}
        pincode={currentPincode}
        city={activeAddress?.city || ''}
        deliveryAddress={activeAddress?.fullAddr || ''}
        deliveryOption={deliveryOption}
        carrierName={carrierLabel}
        items={buildItemsPayload()}
        verifyEndpoint="/payment/verify-payment"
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
    paddingBottom: 130,
    gap: 16,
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
  cofBadge: {
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cofBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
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
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderStyle: 'solid',
  },
  addAddrIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noAddressTitle: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    color: '#7c3aed',
  },
  noAddressSub: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: '#64748b',
    marginTop: 2,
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
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: '#c4b5fd',
    backgroundColor: '#f5f3ff',
  },
  addCardText: {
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
  dividerLine: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 10,
  },
  breakdownRowGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandLabel: {
    fontSize: 14,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090b',
  },
  grandVal: {
    fontSize: 18,
    fontFamily: 'Inter_900Black',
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
    marginBottom: 12,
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
    gap: 10,
  },
  sheetInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 14,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#09090b',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxActive: {
    borderColor: 'transparent',
    backgroundColor: '#7c3aed',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  consentText: {
    fontSize: 11.5,
    fontFamily: 'Inter_500Medium',
    color: '#475569',
    flex: 1,
  },
  sheetSaveBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  sheetSaveBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#ffffff',
  },
  addressItemBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
  },
  addressItemBoxActive: {
    borderWidth: 0,
    borderColor: 'transparent',
    backgroundColor: '#f1f5f9',
  },
  addressItemBoxInactive: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  addrItemName: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    color: '#09090b',
    marginBottom: 2,
  },
  addrItemText: {
    fontSize: 11.5,
    fontFamily: 'Inter_500Medium',
    color: '#64748b',
    lineHeight: 16,
  },
  addAddressToggleBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: '#c4b5fd',
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  addAddressToggleText: {
    fontSize: 12.5,
    fontFamily: 'Inter_700Bold',
    color: '#7c3aed',
  },
  newAddrHeading: {
    fontSize: 13,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090b',
    marginBottom: 4,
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
});
