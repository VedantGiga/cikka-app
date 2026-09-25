import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearCart } from '@/utils/cartHelper';

export interface MallCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// Authentic Bank Logos
const BankLogo = ({ name, size = 32 }: { name: string; size?: number }) => {
  const n = name.toLowerCase();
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
    data?.deliveryMode === 'express' ? 'express' : 'standard'
  );

  // Selected Credit Card index
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(0);

  // Default cards list matching HTML lines 10652-10660
  const [cardsList, setCardsList] = useState([
    { name: 'HDFC Bank', last: '4821', dueText: 'Due in 4 days' },
    { name: 'ICICI Bank', last: '9012', dueText: 'Due in 12 days' },
    { name: 'Axis Bank', last: '3341', dueText: 'Due in 18 days' },
    { name: 'SBI Card', last: '7712', dueText: 'Due in 8 days' },
    { name: 'Kotak Bank', last: '5566', dueText: 'Due in 21 days' },
    { name: 'Yes Bank', last: '2290', dueText: 'Due in 15 days' },
    { name: 'IndusInd Bank', last: '8814', dueText: 'Due in 25 days' },
  ]);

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

  const handleSaveCard = () => {
    if (cardNumber.length >= 4) {
      const last4 = cardNumber.slice(-4);
      const newCard = {
        name: newCardBank || 'HDFC Bank',
        last: last4,
        dueText: 'Due in 30 days',
      };
      setCardsList((prev) => [newCard, ...prev]);
      setSelectedCardIdx(0);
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
      paymentMethod: `${cardsList[selectedCardIdx]?.name || 'HDFC Bank'} (•••• ${cardsList[selectedCardIdx]?.last || '4821'})`,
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

  const selectedCard = cardsList[selectedCardIdx] || cardsList[0] || { name: 'HDFC Bank', last: '4821' };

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

        {/* 2. Select Payment Method (Credit Cards Only) */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>SELECT PAYMENT METHOD</Text>

          <View style={styles.cardsListGap}>
            {cardsList.map((c, idx) => {
              const isSel = idx === selectedCardIdx;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.cardItem,
                    isSel ? styles.cardItemActive : styles.cardItemInactive,
                  ]}
                  onPress={() => setSelectedCardIdx(idx)}
                  activeOpacity={0.85}
                >
                  <View style={styles.cardItemLeft}>
                    <BankLogo name={c.name} />
                    <View>
                      <Text style={styles.cardItemName}>
                        {c.name} •••• {c.last}
                      </Text>
                      <Text style={styles.cardItemDue}>{c.dueText}</Text>
                    </View>
                  </View>
                  <View style={[styles.radioCircle, isSel && styles.radioCircleActive]}>
                    {isSel && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}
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
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closeAddressSheet} />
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
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closeCardSheet} />
        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: cardSheetAnim }] }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Add New Credit Card</Text>
            <TouchableOpacity onPress={closeCardSheet} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sheetForm}>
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
