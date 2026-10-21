import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Svg, { Path, Rect, Circle, Line, Polyline } from 'react-native-svg';
import { apiRequest } from '@/api/client';
import { RazorpayModal } from '@/components/RazorpayModal';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearCart } from '@/utils/cartHelper';
import { useCards, AppCardItem } from '@/context/CardContext';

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

export default function MallCheckoutScreen({ onNavigate, onBack, data }: MallCheckoutScreenProps) {
  // Step: 'checkout' | 'otp'
  const [currentStep, setCurrentStep] = useState<'checkout' | 'otp'>('checkout');

  const [paying, setPaying] = useState(false);
  const [razorpayModalVisible, setRazorpayModalVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 6-digit OTP state with default auto-fill "482910"
  const [otp, setOtp] = useState(['4', '8', '2', '9', '1', '0']);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const [resendTimer, setResendTimer] = useState(24);

  // Selected delivery speed: 'standard' (FREE) vs 'express' (+₹50)
  const [deliveryOption, setDeliveryOption] = useState<'standard' | 'express'>(
    data?.deliveryOption === 'express' || data?.deliveryMode === 'express' ? 'express' : 'standard'
  );

  // Selected Credit Card index
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(0);

  // Dynamic user cards synced from Cikka Pay CardContext
  const { cards: contextCards, addCard: addCardToContext } = useCards();

  const cardsList = useMemo(() => {
    if (!contextCards || contextCards.length === 0) {
      return [];
    }
    return contextCards.map((c) => ({
      id: c.id,
      name: c.bankName || c.name || 'HDFC Bank',
      cardName: c.name || '',
      last: c.last4 || '4821',
      dueText: c.dueText || 'Due in 30 days',
      network: c.network || 'visa',
      balance: c.balance || '',
    }));
  }, [contextCards]);

  // Delivery Address Sheet State
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const addressSheetAnim = useRef(new Animated.Value(600)).current;

  // Saved address state
  const [address, setAddress] = useState({
    name: 'Home · Sujal Sharma',
    fullAddr: 'Flat 402, Prestige Towers, BKC, Bandra East, Mumbai, MH - 400051',
  });

  // Address form fields
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');

  // Add Card Sheet State
  const [cardSheetVisible, setCardSheetVisible] = useState(false);
  const cardSheetAnim = useRef(new Animated.Value(600)).current;
  const [newCardBank, setNewCardBank] = useState('HDFC Bank');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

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
    if (data.product) return [data.product];
    if (data.name) return [data];
    return [];
  }, [data]);

  // Pricing calculations
  const subtotal = data?.subtotal || data?.grandTotal || 24999;
  const ciPointsDiscount = data?.ciPointsDiscount || 0;
  const deliveryFee = deliveryOption === 'express' ? 50 : 0;
  const finalTotal = Math.max(0, subtotal - ciPointsDiscount + deliveryFee);

  // Extract 6-digit pincode from address string
  const extractPincode = (addrStr: string) => {
    const match = addrStr.match(/\b\d{6}\b/);
    return match ? match[0] : '400051';
  };
  const currentPincode = extractPincode(address.fullAddr);

  // Load saved address
  useEffect(() => {
    const loadSavedAddress = async () => {
      try {
        const localSaved = await AsyncStorage.getItem('@cikka_saved_user_address');
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (parsed && parsed.fullAddr) {
            setAddress({
              name: parsed.name ? `Home · ${parsed.name}` : 'Home · Sujal Sharma',
              fullAddr: parsed.fullAddr,
            });
            if (parsed.flatNo) setFlatNo(parsed.flatNo);
            if (parsed.street) setStreet(parsed.street);
            if (parsed.landmark) setLandmark(parsed.landmark);
            if (parsed.pincode) setPincode(parsed.pincode);
            if (parsed.city) setCity(parsed.city);
          }
        }
      } catch (err: any) {
        console.warn(`[Saved Address Load Notice] ${err.message}`);
      }
    };
    loadSavedAddress();
  }, []);

  // OTP Countdown timer
  useEffect(() => {
    if (currentStep === 'otp' && resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((t) => (t > 0 ? t - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [currentStep, resendTimer]);

  const openAddressSheet = () => {
    setAddressSheetVisible(true);
    Animated.spring(addressSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeAddressSheet = () => {
    Animated.timing(addressSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setAddressSheetVisible(false));
  };

  const handleSaveAddress = async () => {
    if (flatNo || street || pincode) {
      const newAddrStr = `${flatNo ? flatNo + ', ' : ''}${street}${city ? ', ' + city : ''}${pincode ? ' – ' + pincode : ''}`;
      const newAddressObj = {
        name: 'Sujal Sharma',
        fullAddr: newAddrStr,
        flatNo,
        street,
        landmark,
        pincode: pincode || currentPincode,
        city: city || 'Mumbai',
        phone: data?.phone || '9876543210',
      };

      setAddress({ name: 'Home · Sujal Sharma', fullAddr: newAddrStr });
      AsyncStorage.setItem('@cikka_saved_user_address', JSON.stringify(newAddressObj)).catch(() => {});
    }
    closeAddressSheet();
  };

  const openCardSheet = () => {
    setCardSheetVisible(true);
    Animated.spring(cardSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeCardSheet = () => {
    Animated.timing(cardSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setCardSheetVisible(false));
  };

  const safeCardIdx = selectedCardIdx < cardsList.length ? selectedCardIdx : 0;
  const selectedCard = cardsList[safeCardIdx] || {
    id: 'default',
    name: 'HDFC Bank',
    cardName: 'HDFC Regalia',
    last: '4821',
    dueText: 'Due in 4 days',
    network: 'visa',
  };

  const handleSaveCard = async () => {
    if (cardNumber.length >= 4) {
      const last4 = cardNumber.replace(/\D/g, '').slice(-4);
      const bank = newCardBank.trim() || 'HDFC Bank';
      let bankType: any = 'other';
      const bLow = bank.toLowerCase();
      if (bLow.includes('hdfc')) bankType = 'hdfc';
      else if (bLow.includes('icici')) bankType = 'icici';
      else if (bLow.includes('axis')) bankType = 'axis';
      else if (bLow.includes('sbi')) bankType = 'sbi';
      else if (bLow.includes('kotak')) bankType = 'kotak';

      await addCardToContext({
        name: bank,
        bankName: bank,
        last4: last4 || '4820',
        expiry: expiry || '12/28',
        cardholder: 'SUJAL P',
        dueText: 'Due in 30 days',
        bankType,
      });
      setSelectedCardIdx(0);
      setCardNumber('');
      setExpiry('');
      setCvv('');
    }
    closeCardSheet();
  };

  // Click "Place Order" on Checkout Screen -> Navigates to 3D Secure OTP Verification
  const handlePlaceOrderClick = () => {
    setCurrentStep('otp');
  };

  // Click "Authorize & Pay" on 3D Secure Verification Screen -> Opens Razorpay Modal
  const handleAuthorizeAndPay = () => {
    setErrorMsg('');
    setRazorpayModalVisible(true);
  };

  const handlePaymentSuccess = (result: { payment_id: string; order_id: string; message: string }) => {
    setRazorpayModalVisible(false);
    setPaying(false);
    clearCart().catch(() => {});
    onNavigate?.('mall-order-placed', {
      step: 'order-placed',
      total: `₹${finalTotal.toLocaleString('en-IN')}`,
      paymentId: result.payment_id,
      orderId: result.order_id || `#CK-${Math.floor(100000 + Math.random() * 900000)}`,
      carrier: deliveryOption === 'express' ? '36-Hr Priority Air Express' : 'Delhivery 3PL Express',
      paymentMethod: `${selectedCard.name} (•••• ${selectedCard.last})`,
    });
  };

  const handlePaymentFailure = (msg: string) => {
    setRazorpayModalVisible(false);
    setPaying(false);
    if (msg && !msg.includes('cancelled by user')) {
      setErrorMsg(msg);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const next = [...otp];
    next[index] = text;
    setOtp(next);
    if (text && index < 5) {
      otpInputs.current[index + 1]?.focus();
    }
  };

  // ─────────────────────────────────────────────────────────────
  // ── STEP 2: 3D SECURE VERIFICATION SCREEN (mall-otp)
  // ─────────────────────────────────────────────────────────────
  if (currentStep === 'otp') {
    return (
      <View style={styles.container}>
        {/* Top Header with Back, Title, and Close */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.circleHeaderBtn}
            onPress={() => setCurrentStep('checkout')}
            activeOpacity={0.8}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="19" y1="12" x2="5" y2="12" />
              <Polyline points="12 19 5 12 12 5" />
            </Svg>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>3D Secure Verification</Text>
          <TouchableOpacity
            style={styles.circleHeaderBtn}
            onPress={() => setCurrentStep('checkout')}
            activeOpacity={0.8}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="18" y1="6" x2="6" y2="18" />
              <Line x1="6" y1="6" x2="18" y2="18" />
            </Svg>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.otpScrollContent}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {/* Main 3D Secure Card */}
          <View style={styles.otpCard}>
            {/* Security Top Row */}
            <View style={styles.otpCardHeader}>
              <View style={styles.otpAuthBadge}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="11" width="18" height="11" rx="2" />
                  <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </Svg>
                <Text style={styles.otpAuthBadgeText}>3D Secure Authorization</Text>
              </View>
              <View style={styles.rbiBadge}>
                <View style={styles.rbiDot} />
                <Text style={styles.rbiText}>RBI Verified</Text>
              </View>
            </View>

            {/* Title & Info */}
            <View style={styles.otpInfoWrap}>
              <Text style={styles.otpMainTitle}>Enter Security OTP</Text>
              <Text style={styles.otpSubtitle}>OTP sent to mobile ending in • 9812</Text>
              <Text style={styles.otpPayingAmount}>
                Paying ₹{finalTotal.toLocaleString('en-IN')} on {selectedCard.name} (•••• {selectedCard.last})
              </Text>
            </View>

            {/* 6 OTP Input Boxes */}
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
                />
              ))}
            </View>

            {/* Auto-filling and Resend row */}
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

            {/* Error message if any */}
            {errorMsg ? (
              <Text style={styles.errorText}>{errorMsg}</Text>
            ) : null}

            {/* Authorize & Pay Button */}
            <TouchableOpacity
              style={[styles.authorizeBtn, paying && styles.placeOrderBtnDisabled]}
              onPress={handleAuthorizeAndPay}
              disabled={paying}
              activeOpacity={0.88}
            >
              <Text style={styles.authorizeBtnText}>
                Authorize & Pay ₹{finalTotal.toLocaleString('en-IN')}
              </Text>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="5" y1="12" x2="19" y2="12" />
                <Polyline points="12 5 19 12 12 19" />
              </Svg>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Razorpay Gateway Modal */}
        <RazorpayModal
          visible={razorpayModalVisible}
          amount={finalTotal}
          productName={itemsList.length > 0 ? itemsList.map((i: any) => i.name || 'Product').join(', ') : (data?.product?.name || data?.name || 'Cikka Mall Order')}
          description="Payment for Cikka Mall Order"
          pincode={currentPincode}
          express={deliveryOption === 'express'}
          items={itemsList.length > 0 ? itemsList : (data?.product ? [data.product] : data?.name ? [data] : [])}
          onClose={() => setRazorpayModalVisible(false)}
          onSuccess={handlePaymentSuccess}
          onFailure={handlePaymentFailure}
        />
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // ── STEP 1: MAIN CHECKOUT SCREEN (mall-checkout)
  // ─────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* ── TOP HEADER ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleHeaderBtn} onPress={onBack} activeOpacity={0.8}>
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
        {/* 1. Delivery Address & Speed Option Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>DELIVERY ADDRESS</Text>
            <TouchableOpacity onPress={openAddressSheet} activeOpacity={0.7} style={styles.editBtn}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>

          {/* Address Line */}
          <View style={styles.addrRow}>
            <View style={styles.homeIconWrap}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <Polyline points="9 22 9 12 15 12 15 22" />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addrName}>{address.name}</Text>
              <Text style={styles.addrText}>{address.fullAddr}</Text>
            </View>
          </View>
        </View>

        {/* 2. Select Payment Method (Credit Cards Only) */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>SELECT PAYMENT METHOD</Text>

          <View style={styles.cardsListGap}>
            {cardsList.length === 0 ? (
              <View style={styles.emptyCardsWrap}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="2" y="5" width="20" height="14" rx="2" />
                  <Line x1="2" y1="10" x2="22" y2="10" />
                </Svg>
                <Text style={styles.emptyCardsTitle}>No cards saved in Cikka Pay</Text>
                <Text style={styles.emptyCardsSub}>Add a credit card below to proceed with payment</Text>
              </View>
            ) : (
              cardsList.map((c, idx) => {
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
                      <BankLogo name={c.name} size={36} />
                      <View style={styles.cardItemTextWrap}>
                        <View style={styles.cardNameRow}>
                          <Text style={styles.cardItemName}>
                            {c.name} •••• {c.last}
                          </Text>
                          <NetworkBadge network={c.network} />
                        </View>
                        <Text style={styles.cardItemDue}>{c.dueText}</Text>
                      </View>
                    </View>
                    <View style={[styles.radioCircle, isSel && styles.radioCircleActive]}>
                      {isSel && <View style={styles.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>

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

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Subtotal</Text>
            <Text style={styles.breakdownVal}>₹{subtotal.toLocaleString('en-IN')}</Text>
          </View>

          {ciPointsDiscount > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>CI Points Discount (20%)</Text>
              <Text style={[styles.breakdownVal, { color: '#059669' }]}>
                -₹{ciPointsDiscount.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Delivery Speed</Text>
            <Text style={[styles.breakdownVal, { color: deliveryOption === 'express' ? '#09090b' : '#059669' }]}>
              {deliveryOption === 'express' ? '+₹50' : 'FREE'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* ── FIXED BOTTOM ACTION BAR ── */}
      <View style={styles.bottomBar}>
        {errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : null}

        <View style={styles.bottomBarContent}>
          <View>
            <Text style={styles.totalPayableLabel}>TOTAL PAYABLE</Text>
            <Text style={styles.totalPayableVal}>₹{finalTotal.toLocaleString('en-IN')}</Text>
          </View>

          <TouchableOpacity
            style={styles.placeOrderBtn}
            onPress={handlePlaceOrderClick}
            activeOpacity={0.88}
          >
            <Text style={styles.placeOrderText}>Place Order</Text>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="5" y1="12" x2="19" y2="12" />
              <Polyline points="12 5 19 12 12 19" />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── ADDRESS BOTTOM SHEET ── */}
      <Modal
        visible={addressSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop onPress={closeAddressSheet} />
        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: addressSheetAnim }] }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Edit Delivery Address</Text>
            <TouchableOpacity onPress={closeAddressSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sheetForm}>
            <TextInput
              style={styles.sheetInput}
              placeholder="House/Flat No., Building Name"
              placeholderTextColor="#94a3b8"
              value={flatNo}
              onChangeText={setFlatNo}
            />
            <TextInput
              style={styles.sheetInput}
              placeholder="Street / Locality / Area"
              placeholderTextColor="#94a3b8"
              value={street}
              onChangeText={setStreet}
            />
            <TextInput
              style={styles.sheetInput}
              placeholder="Landmark (Optional)"
              placeholderTextColor="#94a3b8"
              value={landmark}
              onChangeText={setLandmark}
            />
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.sheetInput, { flex: 1 }]}
                placeholder="PIN Code"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={pincode}
                onChangeText={setPincode}
              />
              <TextInput
                style={[styles.sheetInput, { flex: 1 }]}
                placeholder="City"
                placeholderTextColor="#94a3b8"
                value={city}
                onChangeText={setCity}
              />
            </View>

            <TouchableOpacity style={styles.sheetSaveBtn} onPress={handleSaveAddress} activeOpacity={0.88}>
              <Text style={styles.sheetSaveBtnText}>Save Address</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      {/* ── ADD CARD BOTTOM SHEET ── */}
      <Modal
        visible={cardSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeCardSheet}
      >
        <CikkaBlurBackdrop onPress={closeCardSheet} />
        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: cardSheetAnim }] }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Add New Credit Card</Text>
            <TouchableOpacity onPress={closeCardSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>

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
              placeholder="Bank Name (e.g. HDFC, ICICI, Axis)"
              placeholderTextColor="#94a3b8"
              value={newCardBank}
              onChangeText={setNewCardBank}
            />
            <TextInput
              style={[styles.sheetInput, { letterSpacing: 2 }]}
              placeholder="Card Number"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              maxLength={19}
              value={cardNumber}
              onChangeText={setCardNumber}
            />
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.sheetInput, { flex: 1 }]}
                placeholder="MM/YY"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={5}
                value={expiry}
                onChangeText={setExpiry}
              />
              <TextInput
                style={[styles.sheetInput, { flex: 1 }]}
                placeholder="CVV"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                secureTextEntry
                maxLength={4}
                value={cvv}
                onChangeText={setCvv}
              />
            </View>

            <TouchableOpacity style={styles.sheetSaveBtn} onPress={handleSaveCard} activeOpacity={0.88}>
              <Text style={styles.sheetSaveBtnText}>Save Credit Card</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>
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
    marginBottom: 12,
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
  speedSelectorGap: {
    gap: 10,
    marginTop: 12,
  },
  delOptionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
  },
  delOptionActive: {
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: 'rgba(245, 243, 255, 0.7)',
  },
  delOptionInactive: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  delOptionActiveExpress: {
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: '#faf5ff',
  },
  delOptionInactiveExpress: {
    borderWidth: 1.5,
    borderColor: '#e9d5ff',
    backgroundColor: 'rgba(250, 245, 255, 0.4)',
  },
  delOptionTitle: {
    fontSize: 12.5,
    fontFamily: 'Inter_700Bold',
    color: '#09090b',
  },
  delOptionSub: {
    fontSize: 10.5,
    fontFamily: 'Inter_500Medium',
    color: '#64748b',
    marginTop: 2,
  },
  freeBadge: {
    fontSize: 11.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#059669',
  },
  expressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  expressTitle: {
    fontSize: 13,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090b',
  },
  expressBadge: {
    backgroundColor: '#7c3aed',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 12,
  },
  expressBadgeText: {
    fontSize: 9,
    fontFamily: 'Inter_900Black',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  expressSub: {
    fontSize: 10.5,
    fontFamily: 'Inter_600SemiBold',
    color: '#475569',
    marginTop: 2,
  },
  expressPrice: {
    fontSize: 13,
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
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: 'rgba(245, 243, 255, 0.7)',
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
    borderColor: '#7c3aed',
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
    borderColor: '#7c3aed',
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
    borderStyle: 'dashed',
    borderColor: '#c4b5fd',
    backgroundColor: 'rgba(245, 243, 255, 0.5)',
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
    gap: 8,
  },
  otpAuthBadgeText: {
    fontSize: 13,
    fontFamily: 'Inter_900Black',
    color: '#09090b',
    letterSpacing: -0.2,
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
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: 'rgba(245, 243, 255, 0.7)',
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

  /* ────────────────────────────────────────────── */
  /* ── MODAL BOTTOM SHEETS ── */
  /* ────────────────────────────────────────────── */
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    paddingTop: 14,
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
    marginBottom: 16,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
    gap: 12,
  },
  sheetInput: {
    height: 48,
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
});
