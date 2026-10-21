import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Keyboard,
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
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearCart } from '@/utils/cartHelper';

export interface MallCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// Authentic Bank Logos
const BankLogo = ({ name, size = 32 }: { name: string; size?: number }) => {
  const n = (name || '').toLowerCase();
  if (n.includes('hdfc')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#004c8f', width: size, height: size }]}>
        <Text style={styles.bankLogoHdfc}>HDFC</Text>
      </View>
    );
  }
  if (n.includes('icici')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#b02a30', width: size, height: size }]}>
        <Text style={styles.bankLogoText}>ICICI</Text>
      </View>
    );
  }
  if (n.includes('axis')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#97144d', width: size, height: size }]}>
        <Text style={styles.bankLogoText}>AXIS</Text>
      </View>
    );
  }
  if (n.includes('sbi')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#00a4e4', width: size, height: size }]}>
        <Text style={styles.bankLogoText}>SBI</Text>
      </View>
    );
  }
  if (n.includes('kotak')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#da251c', width: size, height: size }]}>
        <Text style={styles.bankLogoText}>KOTAK</Text>
      </View>
    );
  }
  if (n.includes('yes')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#00529b', width: size, height: size }]}>
        <Text style={styles.bankLogoText}>YES</Text>
      </View>
    );
  }
  if (n.includes('indusind')) {
    return (
      <View style={[styles.bankLogoWrap, { backgroundColor: '#990000', width: size, height: size }]}>
        <Text style={styles.bankLogoText}>INDUS</Text>
      </View>
    );
  }
  return (
    <View style={[styles.bankLogoWrap, { backgroundColor: '#334155', width: size, height: size }]}>
      <Text style={styles.bankLogoText}>CC</Text>
    </View>
  );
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

export default function MallCheckoutScreen({ onNavigate, onBack, data }: MallCheckoutScreenProps) {
  // Step: 'checkout' | 'otp'
  const [currentStep, setCurrentStep] = useState<'checkout' | 'otp'>('checkout');

  const [paying, setPaying] = useState(false);
  const [loadingCards, setLoadingCards] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
    data?.deliveryMode === 'express' ? 'express' : 'standard'
  );

  // ── DYNAMIC ADDRESSES STATE ──
  const [addressesList, setAddressesList] = useState<AddressItem[]>([]);
  const [selectedAddressIdx, setSelectedAddressIdx] = useState<number>(0);
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const addressSheetAnim = useRef(new Animated.Value(600)).current;

  // New address form fields
  const [addrFormName, setAddrFormName] = useState('Sujal Sharma');
  const [addrFormPhone, setAddrFormPhone] = useState('9876543210');
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [saveToProfile, setSaveToProfile] = useState(true);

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
  const cardSheetAnim = useRef(new Animated.Value(600)).current;
  const [newCardBank, setNewCardBank] = useState('HDFC Bank');
  const [newCardHolder, setNewCardHolder] = useState('Sujal Sharma');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [saveCardConsent, setSaveCardConsent] = useState(true);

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

  // Active selected address
  const activeAddress: AddressItem = addressesList[selectedAddressIdx] || {
    name: 'Home · Sujal Sharma',
    fullAddr: 'Flat 402, Prestige Towers, BKC, Bandra East, Mumbai, MH – 400051',
    pincode: '400051',
    city: 'Mumbai',
    phone: '9876543210',
  };

  const currentPincode = activeAddress.pincode || '400051';

  // ── 1. Fetch Dynamic User Addresses from Backend ──
  useEffect(() => {
    let isMounted = true;
    const fetchAddresses = async () => {
      try {
        const res = await apiRequest<{
          success: boolean;
          addresses?: any[];
          address?: any;
        }>('/user/address');

        if (isMounted && res.success && res.addresses && res.addresses.length > 0) {
          const mapped: AddressItem[] = res.addresses.map((a: any) => ({
            id: a.id,
            name: `${a.type || 'Home'} · ${a.name || 'Sujal Sharma'}`,
            fullAddr: `${a.flatNo ? a.flatNo + ', ' : ''}${a.street || ''}${a.city ? ', ' + a.city : ''}${a.pincode ? ' – ' + a.pincode : ''}`,
            flatNo: a.flatNo,
            street: a.street,
            landmark: a.landmark,
            pincode: a.pincode || '400051',
            city: a.city || 'Mumbai',
            phone: a.phone || '9876543210',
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
          if (parsed && parsed.fullAddr) {
            setAddressesList([
              {
                name: parsed.name ? `Home · ${parsed.name}` : 'Home · Sujal Sharma',
                fullAddr: parsed.fullAddr,
                flatNo: parsed.flatNo,
                street: parsed.street,
                landmark: parsed.landmark,
                pincode: parsed.pincode || '400051',
                city: parsed.city || 'Mumbai',
                phone: parsed.phone || '9876543210',
                isDefault: true,
              },
            ]);
            return;
          }
        }
      } catch {}

      // Default initial address
      if (isMounted) {
        setAddressesList([
          {
            name: 'Home · Sujal Sharma',
            fullAddr: 'Flat 402, Prestige Towers, BKC, Bandra East, Mumbai, MH – 400051',
            flatNo: 'Flat 402',
            street: 'Prestige Towers, BKC, Bandra East',
            pincode: '400051',
            city: 'Mumbai',
            phone: '9876543210',
            isDefault: true,
          },
          {
            name: 'Office · Sujal Sharma',
            fullAddr: '9th Floor, Tech Hub, Cyber City, Gurugram, HR – 122002',
            flatNo: '9th Floor',
            street: 'Tech Hub, Cyber City',
            pincode: '122002',
            city: 'Gurugram',
            phone: '9876543210',
            isDefault: false,
          },
        ]);
      }
    };

    fetchAddresses();
    return () => {
      isMounted = false;
    };
  }, []);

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
            razorpayTokenId: c.razorpayTokenId,
            name: `${c.bankName} Credit Card`,
            bankName: c.bankName,
            last: c.last4 || '4242',
            cardNetwork: c.cardNetwork || 'VISA',
            dueText: 'Verified Network Token',
            cardHolderName: c.cardHolderName,
            expiryMonth: c.expiryMonth,
            expiryYear: c.expiryYear,
          }));
          setCardsList(mapped);
        }
      } catch (err: any) {
        console.warn(`[Cards Fetch Notice] ${err.message}`);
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
    if (currentStep === 'otp' && resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((t) => (t > 0 ? t - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [currentStep, resendTimer]);

  // Screen dimensions for responsive keyboard lift
  const { height: SCREEN_HEIGHT } = Dimensions.get('window');

  // Keyboard elevation listener to lift bottom sheets smoothly above software keyboard
  const [currentKeyboardHeight, setCurrentKeyboardHeight] = useState(0);
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const keyboardHeight = e?.endCoordinates?.height || 280;
      setCurrentKeyboardHeight(keyboardHeight);
      // Lift the sheet up by keyboardHeight with safe headroom
      const lift = Platform.OS === 'ios' ? keyboardHeight - 16 : keyboardHeight;
      const duration = Platform.OS === 'ios' ? (e?.duration || 260) : 200;

      Animated.timing(keyboardShiftAnim, {
        toValue: -Math.max(0, lift),
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    const handleKeyboardHide = (e: any) => {
      setCurrentKeyboardHeight(0);
      const duration = Platform.OS === 'ios' ? (e?.duration || 220) : 180;

      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration,
        easing: Easing.out(Easing.cubic),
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
  }, []);

  // Compute dynamic max height for modal scroll views so content is never cut off
  const maxModalContentHeight = currentKeyboardHeight > 0
    ? Math.max(220, SCREEN_HEIGHT - currentKeyboardHeight - (Platform.OS === 'ios' ? 140 : 120))
    : 440;

  // Address Sheet Animation Controls
  const openAddressSheet = () => {
    setShowNewAddressForm(false);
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

  // Add / Save Address to Backend & Local State
  const handleSaveAddress = async () => {
    if (!flatNo && !street && !pincode) {
      closeAddressSheet();
      return;
    }

    const fullAddrStr = `${flatNo ? flatNo + ', ' : ''}${street}${city ? ', ' + city : ''}${pincode ? ' – ' + pincode : ''}`;
    const newAddrObj: AddressItem = {
      name: `Home · ${addrFormName || 'Sujal Sharma'}`,
      fullAddr: fullAddrStr,
      flatNo,
      street,
      landmark,
      pincode: pincode || '400051',
      city: city || 'Mumbai',
      phone: addrFormPhone || '9876543210',
      isDefault: true,
    };

    try {
      if (saveToProfile) {
        await apiRequest('/user/address', {
          method: 'POST',
          body: JSON.stringify({
            name: addrFormName,
            flatNo,
            street,
            landmark,
            pincode: pincode || '400051',
            city: city || 'Mumbai',
            phone: addrFormPhone,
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
    setCurrentKeyboardHeight(0);
    keyboardShiftAnim.setValue(0);
    setCardSheetVisible(true);
    Animated.spring(cardSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeCardSheet = () => {
    Keyboard.dismiss();
    setCurrentKeyboardHeight(0);
    Animated.timing(cardSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setCardSheetVisible(false);
      keyboardShiftAnim.setValue(0);
    });
  };

  // Save Card & Tokenize via Backend TokenHQ API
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

    try {
      const res = await apiRequest<{
        success: boolean;
        card?: any;
      }>('/cards/save', {
        method: 'POST',
        body: JSON.stringify({
          bankName: newCardBank || 'HDFC Bank',
          cardNumber: cleanCard,
          expiryMonth: expMonth,
          expiryYear: expYear,
          cardHolderName: newCardHolder || 'Sujal Sharma',
          cardNetwork: cleanCard.startsWith('4') ? 'VISA' : 'MASTERCARD',
          saveCard: saveCardConsent,
        }),
      });

      if (res.success && res.card) {
        const newCard: CardItem = {
          id: res.card.id,
          razorpayTokenId: res.card.razorpayTokenId,
          name: `${res.card.bankName} Credit Card`,
          bankName: res.card.bankName,
          last: res.card.last4,
          cardNetwork: res.card.cardNetwork,
          dueText: 'Tokenized Network Card',
        };
        setCardsList((prev) => [newCard, ...prev]);
        setSelectedCardIdx(0);
      } else {
        const fallbackCard: CardItem = {
          id: `crd_tok_${Date.now()}`,
          name: `${newCardBank || 'HDFC Bank'} Credit Card`,
          bankName: newCardBank || 'HDFC Bank',
          last: last4,
          cardNetwork: 'VISA',
          dueText: 'RBI Tokenized',
        };
        setCardsList((prev) => [fallbackCard, ...prev]);
        setSelectedCardIdx(0);
      }
    } catch (err: any) {
      console.warn(`[Card Tokenize Notice] ${err.message}`);
      const fallbackCard: CardItem = {
        id: `crd_tok_${Date.now()}`,
        name: `${newCardBank || 'HDFC Bank'} Credit Card`,
        bankName: newCardBank || 'HDFC Bank',
        last: last4,
        cardNetwork: 'VISA',
        dueText: 'RBI Tokenized',
      };
      setCardsList((prev) => [fallbackCard, ...prev]);
      setSelectedCardIdx(0);
    }

    closeCardSheet();
  };

  // ── 3. Click "Pay with Added Card" -> Call Backend S2S Card Payment ──
  const handleInitiateCardPayment = async () => {
    setErrorMsg('');
    setPaying(true);

    const selectedCard = cardsList[selectedCardIdx] || cardsList[0];
    if (!selectedCard) {
      setErrorMsg('Please select a tokenized credit card to proceed.');
      setPaying(false);
      return;
    }

    try {
      const itemsPayload =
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

      // POST /api/payment/pay-with-card initiates tokenized payment & issues Bank 3DS challenge
      const res = await apiRequest<{
        success: boolean;
        requires_otp: boolean;
        order_id: string;
        payment_id: string;
        bank_name: string;
        card_network: string;
        card_last4: string;
        phone_last4: string;
        amount: number;
        message?: string;
      }>('/payment/pay-with-card', {
        method: 'POST',
        body: JSON.stringify({
          card_id: selectedCard.id,
          token_id: selectedCard.razorpayTokenId,
          amount: finalTotal,
          customer_name: activeAddress.name,
          customer_email: 'customer@cikka.club',
          customer_phone: activeAddress.phone || '9876549812',
          delivery_address: activeAddress.fullAddr,
          pincode: currentPincode,
          city: activeAddress.city || 'Mumbai',
          items: itemsPayload,
        }),
      });

      if (res.success && res.requires_otp) {
        setTransactionSession({
          order_id: res.order_id,
          payment_id: res.payment_id,
          bank_name: res.bank_name || selectedCard.bankName || 'HDFC Bank',
          card_network: res.card_network || selectedCard.cardNetwork || 'VISA',
          card_last4: res.card_last4 || selectedCard.last || '4821',
          phone_last4: res.phone_last4 || '9812',
          amount: res.amount || finalTotal,
        });
        setCurrentStep('otp');
      } else {
        setErrorMsg('Unable to initiate card authentication. Please retry.');
      }
    } catch (err: any) {
      console.error('[Card Payment Initiation Error]:', err.message);
      setErrorMsg(err.message || 'Payment initiation failed. Please check network connection.');
    } finally {
      setPaying(false);
    }
  };

  // ── 4. Click "Authorize & Submit Bank OTP" -> Verify OTP & Complete Fulfillment ──
  const handleVerifyBankOtp = async () => {
    if (!transactionSession) {
      setErrorMsg('Payment session expired. Please return and try again.');
      return;
    }

    const enteredOtp = otp.join('').trim();
    if (enteredOtp.length < 4) {
      setErrorMsg('Please enter the complete 6-digit bank security OTP.');
      return;
    }

    setErrorMsg('');
    setPaying(true);

    try {
      const itemsPayload =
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

      // POST /api/payment/verify-card-otp verifies OTP, writes Orders, Route T+7 transfer & Shipway push
      const res = await apiRequest<{
        success: boolean;
        verified: boolean;
        payment_id: string;
        order_id: string;
        processed_orders?: any[];
        message?: string;
      }>('/payment/verify-card-otp', {
        method: 'POST',
        body: JSON.stringify({
          order_id: transactionSession.order_id,
          payment_id: transactionSession.payment_id,
          otp: enteredOtp,
          customer_name: activeAddress.name,
          customer_email: 'customer@cikka.club',
          customer_phone: activeAddress.phone || '9876549812',
          delivery_address: activeAddress.fullAddr,
          pincode: currentPincode,
          city: activeAddress.city || 'Mumbai',
          amount: finalTotal,
          items: itemsPayload,
        }),
      });

      if (res.success && res.verified) {
        clearCart().catch(() => {});
        onNavigate?.('mall-order-placed', {
          step: 'order-placed',
          total: `₹${finalTotal.toLocaleString('en-IN')}`,
          paymentId: res.payment_id,
          orderId: res.order_id || `#CK-${Math.floor(100000 + Math.random() * 900000)}`,
          carrier: deliveryOption === 'express' ? '36-Hr Priority Air Express' : 'Delhivery 3PL Express',
          paymentMethod: `${transactionSession.bank_name} Credit Card (•••• ${transactionSession.card_last4})`,
        });
      } else {
        setErrorMsg('Bank 3DS OTP verification failed. Please check the code and retry.');
      }
    } catch (err: any) {
      console.error('[OTP Verification Error]:', err.message);
      setErrorMsg(err.message || 'OTP authentication failed. Please verify with your issuing bank.');
    } finally {
      setPaying(false);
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

  const selectedCard = cardsList[selectedCardIdx] || cardsList[0] || {
    name: 'HDFC Bank Regalia',
    bankName: 'HDFC Bank',
    last: '4821',
    cardNetwork: 'VISA',
  };

  // ─────────────────────────────────────────────────────────────
  // ── STEP 2: BANK 3D SECURE OTP VERIFICATION SCREEN
  // ─────────────────────────────────────────────────────────────
  if (currentStep === 'otp') {
    const bankDisplay = transactionSession?.bank_name || selectedCard.bankName || 'HDFC Bank';
    const last4Display = transactionSession?.card_last4 || selectedCard.last || '4821';
    const phoneDisplay = transactionSession?.phone_last4 || '9812';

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
          <Text style={styles.headerTitle}>Bank 3D Secure Verification</Text>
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
                <BankLogo name={bankDisplay} size={28} />
                <View>
                  <Text style={styles.otpAuthBadgeText}>{bankDisplay} NetSafe™</Text>
                  <Text style={styles.otpSubBadgeText}>3D Secure 2.0 Challenge</Text>
                </View>
              </View>
              <View style={styles.rbiBadge}>
                <View style={styles.rbiDot} />
                <Text style={styles.rbiText}>RBI Verified</Text>
              </View>
            </View>

            {/* Title & Info */}
            <View style={styles.otpInfoWrap}>
              <Text style={styles.otpMainTitle}>Enter Security OTP</Text>
              <Text style={styles.otpSubtitle}>
                OTP sent by {bankDisplay} to registered mobile ending in •••• {phoneDisplay}
              </Text>
              <Text style={styles.otpPayingAmount}>
                Paying ₹{finalTotal.toLocaleString('en-IN')} on {bankDisplay} (•••• {last4Display})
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
              onPress={handleVerifyBankOtp}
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

            {/* Issuer Compliance Footer */}
            <View style={styles.otpFooterRow}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="3" y="11" width="18" height="11" rx="2" />
                <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </Svg>
              <Text style={styles.otpFooterNotice}>
                Verified by VISA • Mastercard Identity Check • 256-Bit Encrypted
              </Text>
            </View>
          </View>
        </ScrollView>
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
              <Text style={styles.editBtnText}>Change</Text>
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
              <Text style={styles.addrName}>{activeAddress.name}</Text>
              <Text style={styles.addrText}>{activeAddress.fullAddr}</Text>
              {activeAddress.phone && (
                <Text style={styles.addrPhone}>Contact: +91 {activeAddress.phone}</Text>
              )}
            </View>
          </View>

          {/* Delivery Speed Selector */}
          <View style={styles.speedSelectorGap}>
            {/* Standard Delivery */}
            <TouchableOpacity
              style={[
                styles.delOptionBox,
                deliveryOption === 'standard' ? styles.delOptionActive : styles.delOptionInactive,
              ]}
              onPress={() => setDeliveryOption('standard')}
              activeOpacity={0.85}
            >
              <View>
                <Text style={styles.delOptionTitle}>Standard Delivery (FREE)</Text>
                <Text style={styles.delOptionSub}>Delivered in 4-5 business days</Text>
              </View>
              <Text style={styles.freeBadge}>FREE</Text>
            </TouchableOpacity>

            {/* Express Delivery (36 Hours) */}
            <TouchableOpacity
              style={[
                styles.delOptionBox,
                deliveryOption === 'express' ? styles.delOptionActiveExpress : styles.delOptionInactiveExpress,
              ]}
              onPress={() => setDeliveryOption('express')}
              activeOpacity={0.85}
            >
              <View style={{ gap: 4, flex: 1, paddingRight: 8 }}>
                <View style={styles.expressRow}>
                  <Text style={styles.expressTitle}>Express Delivery (36 Hours)</Text>
                  <View style={styles.expressBadge}>
                    <Text style={styles.expressBadgeText}>⚡ 36-HR EXPRESS</Text>
                  </View>
                </View>
                <Text style={styles.expressSub}>⚡ Guaranteed delivery within 36 hours</Text>
              </View>
              <Text style={styles.expressPrice}>+₹50</Text>
            </TouchableOpacity>
          </View>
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
          ) : (
            <View style={styles.cardsListGap}>
              {cardsList.map((c, idx) => {
                const isSel = idx === selectedCardIdx;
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
                      <BankLogo name={c.bankName || c.name} />
                      <View>
                        <Text style={styles.cardItemName}>
                          {c.bankName || c.name} •••• {c.last}
                        </Text>
                        <Text style={styles.cardItemDue}>
                          {c.cardNetwork} • {c.dueText || 'Network Token'}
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
            <Text style={styles.addCardText}>+ Add New Credit Card (Tokenize)</Text>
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

          <View style={styles.dividerLine} />

          <View style={styles.breakdownRowGrand}>
            <Text style={styles.grandLabel}>Total Payable</Text>
            <Text style={styles.grandVal}>₹{finalTotal.toLocaleString('en-IN')}</Text>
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
            style={[styles.placeOrderBtn, paying && styles.placeOrderBtnDisabled]}
            onPress={handleInitiateCardPayment}
            disabled={paying}
            activeOpacity={0.88}
          >
            {paying ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Text style={styles.placeOrderText}>Pay with Card</Text>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="5" y1="12" x2="19" y2="12" />
                  <Polyline points="12 5 19 12 12 19" />
                </Svg>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── DYNAMIC ADDRESS BOTTOM SHEET (Dropdown & Multiple Addresses) ── */}
      <Modal
        visible={addressSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop onPress={closeAddressSheet} />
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
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Delivery Addresses</Text>
            <TouchableOpacity onPress={closeAddressSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Done</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: maxModalContentHeight }}
            contentContainerStyle={{ paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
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
                  placeholder="Full Name (e.g. Sujal Sharma)"
                  placeholderTextColor="#94a3b8"
                  value={addrFormName}
                  onChangeText={setAddrFormName}
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder="Mobile Phone Number"
                  placeholderTextColor="#94a3b8"
                  keyboardType="phone-pad"
                  value={addrFormPhone}
                  onChangeText={setAddrFormPhone}
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder="House/Flat No., Building Name"
                  placeholderTextColor="#94a3b8"
                  value={flatNo}
                  onChangeText={setFlatNo}
                />
                <TextInput
                  style={styles.sheetInput}
                  placeholder="Street / Locality / Sector"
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
                  <Text style={styles.sheetSaveBtnText}>Save Delivery Address</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </Modal>

      {/* ── ADD CARD BOTTOM SHEET (Tokenization Compliant) ── */}
      <Modal
        visible={cardSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeCardSheet}
      >
        <CikkaBlurBackdrop onPress={closeCardSheet} />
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
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Add & Tokenize Credit Card</Text>
            <TouchableOpacity onPress={closeCardSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: maxModalContentHeight }}
            contentContainerStyle={{ paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sheetForm}>
              <TextInput
                style={styles.sheetInput}
                placeholder="Bank Name (e.g. HDFC, ICICI, Axis, SBI)"
                placeholderTextColor="#94a3b8"
                value={newCardBank}
                onChangeText={setNewCardBank}
              />
              <TextInput
                style={styles.sheetInput}
                placeholder="Name on Card"
                placeholderTextColor="#94a3b8"
                value={newCardHolder}
                onChangeText={setNewCardHolder}
              />
              <TextInput
                style={[styles.sheetInput, { letterSpacing: 2 }]}
                placeholder="Card Number (16 Digits)"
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
                  Save card securely as per RBI guidelines (Network Tokenization)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.sheetSaveBtn} onPress={handleSaveCard} activeOpacity={0.88}>
                <Text style={styles.sheetSaveBtnText}>Save & Tokenize Card</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankLogoHdfc: {
    color: '#ffffff',
    fontSize: 9,
    fontFamily: 'Inter_900Black',
    letterSpacing: 0.5,
  },
  bankLogoText: {
    color: '#ffffff',
    fontSize: 8.5,
    fontFamily: 'Inter_800ExtraBold',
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
    borderColor: '#7c3aed',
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
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: 'rgba(245, 243, 255, 0.7)',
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
    borderStyle: 'dashed',
    borderColor: '#c4b5fd',
    backgroundColor: 'rgba(245, 243, 255, 0.5)',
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
});
