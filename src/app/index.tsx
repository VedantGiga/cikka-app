import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Image,
  Modal,
  Platform,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  GlowDot,
  GlassCard,
  TopHeader,
  BottomTabBar,
  CikkaIcon,
} from '@/components/CikkaComponents';
import {
  rewardProducts,
  mallProducts,
  initialSavedCards,
  RewardProduct,
  MallProduct,
  SavedCard,
} from '@/constants/cikka_data';

import CikkaWebApp from '@/components/CikkaWebApp';

const { width } = Dimensions.get('window');

function FadeInView({ children, style }: { children: React.ReactNode; style?: any }) {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return (
    <Animated.View style={[{ flex: 1, opacity: fadeAnim }, style]}>
      {children}
    </Animated.View>
  );
}

export default function App() {
  if (Platform.OS === 'web') {
    return <CikkaWebApp />;
  }

  // Navigation & Screens state
  const [currentScreen, setCurrentScreen] = useState<string>('splash');
  const [screenHistory, setScreenHistory] = useState<string[]>([]);

  // Onboarding checkbox state
  const [termsAccepted, setTermsAccepted] = useState<boolean>(true);

  // Onboarding verification steps state
  const [verifyStep1, setVerifyStep1] = useState<boolean>(false);
  const [verifyStep2, setVerifyStep2] = useState<boolean>(false);
  const [verifyStep3, setVerifyStep3] = useState<boolean>(false);
  const [verifyBtnVisible, setVerifyBtnVisible] = useState<boolean>(false);

  // User details & balances state
  const [totalCash, setTotalCash] = useState<number>(12450);
  const [totalPoints, setTotalPoints] = useState<number>(8204);
  const [kycVerified, setKycVerified] = useState<boolean>(true);
  const [userName, setUserName] = useState<string>('Sujal P');

  // Input States
  const [phoneInput, setPhoneInput] = useState<string>('9876543210');
  const [otpInput, setOtpInput] = useState<string>('1234');
  const [panInput, setPanInput] = useState<string>('ABCDE1234F');

  // Cards State
  const [savedCards, setSavedCards] = useState<SavedCard[]>(initialSavedCards);
  const [selectedCardId, setSelectedCardId] = useState<string>('card_1');
  const [cardLayoutHorizontal, setCardLayoutHorizontal] = useState<boolean>(true);

  // New Card Input State
  const [newCardNumber, setNewCardNumber] = useState<string>('');
  const [newCardExpiry, setNewCardExpiry] = useState<string>('');
  const [newCardBank, setNewCardBank] = useState<string>('AXIS Bank');
  const [newCardHolder, setNewCardHolder] = useState<string>('SUJAL P');

  // Mall State
  const [selectedMallCategory, setSelectedMallCategory] = useState<string>('All');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [mallCart, setMallCart] = useState<any[]>([]);
  const [pincode, setPincode] = useState<string>('560001');
  const [expressDelivery, setExpressDelivery] = useState<boolean>(false);
  const [redeemPointsActive, setRedeemPointsActive] = useState<boolean>(false);

  // Rewards State
  const [selectedRewardCategory, setSelectedRewardCategory] = useState<string>('All');
  const [rewardWishlist, setRewardWishlist] = useState<string[]>([]);
  const [rewardCartItems, setRewardCartItems] = useState<any[]>([]);
  const [rewardsSearchQuery, setRewardsSearchQuery] = useState<string>('');

  // Bottom sheets / Modals state
  const [cashbackModalVisible, setCashbackModalVisible] = useState<boolean>(false);
  const [withdrawAmount, setWithdrawAmount] = useState<string>('12450');
  const [cardDetailsModalVisible, setCardDetailsModalVisible] = useState<boolean>(false);
  const [detailCard, setDetailCard] = useState<SavedCard | null>(null);

  // Pay sheet state
  const [payAmountType, setPayAmountType] = useState<'total' | 'min' | 'custom'>('total');
  const [customPayAmount, setCustomPayAmount] = useState<string>('');
  const [paySheetVisible, setPaySheetVisible] = useState<boolean>(false);
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('gpay');

  // UPI Processing state
  const [upiStatusTitle, setUpiStatusTitle] = useState<string>('Opening Partner App...');
  const [upiStatusDesc, setUpiStatusDesc] = useState<string>('Please complete the payment securely.');
  const [upiStatusIcon, setUpiStatusIcon] = useState<string>('Smartphone');
  const [earnedCash, setEarnedCash] = useState<number>(0);
  const [earnedPoints, setEarnedPoints] = useState<number>(0);

  // Success screen details
  const [placedOrderId, setPlacedOrderId] = useState<string>('');
  const [placedOrderEta, setPlacedOrderEta] = useState<string>('');

  // Notifications State
  const [notifications, setNotifications] = useState<any[]>([
    { id: '1', title: 'Cashback Credited', desc: '₹42 cashback credited for HDFC Bank bill payment.', time: '1 hour ago' },
    { id: '2', title: 'Points Earned', desc: '482 CI points added to your account.', time: '1 hour ago' },
    { id: '3', title: 'Order Arriving Today', desc: 'Your Zara Summer Floral Dress is out for delivery.', time: '4 hours ago' },
  ]);

  // Orders State
  const [ordersList, setOrdersList] = useState<any[]>([
    { id: 'CIO983172', type: 'mall', title: 'Summer Floral Dress', brand: 'Zara', price: '₹1,499', status: 'In Transit', time: 'Yesterday' },
    { id: 'CIR883719', type: 'reward', title: 'Swiggy Money Voucher', brand: 'Voucher', price: '1,000 pts', status: 'Delivered', time: '3 days ago' },
  ]);

  // Splash auto-dismiss timer
  useEffect(() => {
    if (currentScreen === 'splash') {
      const timer = setTimeout(() => {
        setCurrentScreen('auth-mobile');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [currentScreen]);

  // Navigate helper
  const navigateTo = (screen: string) => {
    setScreenHistory((prev) => [...prev, currentScreen]);
    setCurrentScreen(screen);
  };

  // Nav back helper
  const navigateBack = () => {
    if (screenHistory.length > 0) {
      const prev = screenHistory[screenHistory.length - 1];
      setScreenHistory((prevHist) => prevHist.slice(0, -1));
      setCurrentScreen(prev);
    } else {
      setCurrentScreen('home');
    }
  };

  // Onboarding verification loader simulator
  const handleVerificationStart = () => {
    let finalPan = panInput.trim();
    if (!finalPan || finalPan.length < 10) {
      finalPan = 'ABCDE1234F';
      setPanInput('ABCDE1234F');
    }
    setVerifyStep1(false);
    setVerifyStep2(false);
    setVerifyStep3(false);
    setVerifyBtnVisible(false);
    navigateTo('auth-verify');

    setTimeout(() => {
      setVerifyStep1(true);
      setTimeout(() => {
        setVerifyStep2(true);
        setTimeout(() => {
          setVerifyStep3(true);
          setTimeout(() => {
            setVerifyBtnVisible(true);
          }, 800);
        }, 800);
      }, 800);
    }, 800);
  };

  // Handle cashback withdrawal
  const handleCashbackWithdrawal = () => {
    const amt = parseFloat(withdrawAmount) || 0;
    if (amt <= 0 || amt > totalCash) {
      Alert.alert('Invalid Amount', 'Please enter a valid cashback amount.');
      return;
    }
    setTotalCash((prev) => prev - amt);
    setCashbackModalVisible(false);
    Alert.alert('Withdrawal Successful', `₹${amt.toLocaleString('en-IN')} transferred to your bank account.`);
  };

  // Handle billing payment options
  const getSelectedCard = () => {
    return savedCards.find((c) => c.id === selectedCardId) || savedCards[0];
  };

  const getPayAmount = () => {
    const card = getSelectedCard();
    if (!card) return 0;
    if (payAmountType === 'total') return card.due;
    if (payAmountType === 'min') return Math.round(card.due * 0.05);
    return parseFloat(customPayAmount) || 0;
  };

  // Handle bill payment UPI process simulation
  const handleProcessPayment = () => {
    setPaySheetVisible(false);
    navigateTo('upi-processing');

    setUpiStatusTitle('Opening Partner App...');
    setUpiStatusDesc('Please complete the payment securely in the background.');
    setUpiStatusIcon('Smartphone');

    setTimeout(() => {
      setUpiStatusTitle('Verifying Payment...');
      setUpiStatusDesc('Checking transaction status with your bank.');
      setUpiStatusIcon('Landmark');

      setTimeout(() => {
        const cash = Math.floor(Math.random() * 21 + 20);
        const pts = Math.floor(Math.random() * 601 + 300);
        setEarnedCash(cash);
        setEarnedPoints(pts);

        // Update card due and add rewards
        setTotalCash((c) => c + cash);
        setTotalPoints((p) => p + pts);

        const activeCard = getSelectedCard();
        if (activeCard) {
          setSavedCards((prevCards) =>
            prevCards.map((c) => (c.id === activeCard.id ? { ...c, due: Math.max(0, c.due - getPayAmount()) } : c))
          );
        }

        navigateTo('payment-success');
      }, 2000);
    }, 1500);
  };

  // Card list and slider additions
  const handleAddCard = () => {
    if (newCardNumber.replace(/\s/g, '').length < 4) {
      Alert.alert('Invalid Card', 'Please enter card digits.');
      return;
    }
    const newCard: SavedCard = {
      id: 'card_' + (savedCards.length + 1),
      bank: newCardBank,
      due: 0,
      days: '—',
      last4: newCardNumber.slice(-4),
      expiry: newCardExpiry || 'MM/YY',
      theme: ['#3b0764', '#1e1b4b', '#4338ca'],
    };
    setSavedCards([...savedCards, newCard]);
    setSelectedCardId(newCard.id);
    setNewCardNumber('');
    setNewCardExpiry('');
    setCurrentScreen('pay');
  };

  const handleRemoveCard = (cardId: string) => {
    setSavedCards((prev) => prev.filter((c) => c.id !== cardId));
    setCardDetailsModalVisible(false);
  };

  // Mall Cart actions
  const handleAddToMallCart = (prod: MallProduct) => {
    const existing = mallCart.find((i) => i.name === prod.name);
    if (existing) {
      setMallCart((prev) =>
        prev.map((i) => (i.name === prod.name ? { ...i, qty: i.qty + 1 } : i))
      );
    } else {
      setMallCart((prev) => [...prev, { ...prod, qty: 1 }]);
    }
    Alert.alert('Success', `${prod.name} added to cart!`);
  };

  const updateMallCartQty = (name: string, delta: number) => {
    setMallCart((prev) =>
      prev
        .map((i) => (i.name === name ? { ...i, qty: Math.max(0, i.qty + delta) } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const getMallCartSubtotal = () => {
    return mallCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  };

  const getMallCartDiscount = () => {
    return redeemPointsActive ? 200 : 0;
  };

  const getMallCartGrandTotal = () => {
    const sub = getMallCartSubtotal();
    const disc = getMallCartDiscount();
    const delivery = expressDelivery ? 50 : 0;
    return Math.max(0, sub - disc + delivery);
  };

  const handlePlaceMallOrder = () => {
    if (redeemPointsActive) {
      if (totalPoints < 1000) {
        Alert.alert('Low Points', 'You do not have enough CI Points.');
        return;
      }
      setTotalPoints((prev) => prev - 1000);
    }
    const orderId = 'CIO' + Math.floor(100000 + Math.random() * 900000);
    const eta = new Date();
    eta.setDate(eta.getDate() + 5);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const etaStr = `Arriving by ${days[eta.getDay()]}, ${eta.getDate()} ${months[eta.getMonth()]}`;

    setPlacedOrderId(orderId);
    setPlacedOrderEta(etaStr);
    setOrdersList((prev) => [
      {
        id: orderId,
        type: 'mall',
        title: mallCart[0]?.name || 'Retail Order',
        brand: mallCart[0]?.brand || 'Mall Store',
        price: `₹${getMallCartGrandTotal().toLocaleString('en-IN')}`,
        status: 'Preparing Order',
        time: 'Just now',
      },
      ...prev,
    ]);

    setMallCart([]);
    navigateTo('order-placed-success');
  };

  // Rewards wishlist and redemptions
  const handleToggleRewardWish = (prodName: string) => {
    if (rewardWishlist.includes(prodName)) {
      setRewardWishlist((prev) => prev.filter((n) => n !== prodName));
    } else {
      setRewardWishlist((prev) => [...prev, prodName]);
    }
  };

  const handleAddToRewardCart = (prod: RewardProduct) => {
    const existing = rewardCartItems.find((i) => i.name === prod.name);
    if (!existing) {
      setRewardCartItems((prev) => [...prev, prod]);
    }
    navigateTo('reward-cart');
  };

  const getRewardCartTotalPoints = () => {
    return rewardCartItems.reduce((sum, item) => sum + parseInt(item.pts.replace(/,/g, '')), 0);
  };

  const handlePlaceRewardOrder = () => {
    const cost = getRewardCartTotalPoints();
    if (totalPoints < cost) {
      Alert.alert('Low Points', 'You do not have enough CI Points.');
      return;
    }
    setTotalPoints((prev) => prev - cost);

    const orderId = 'CIR' + Math.floor(100000 + Math.random() * 900000);
    const eta = new Date();
    eta.setDate(eta.getDate() + 6);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const etaStr = `Arriving by ${days[eta.getDay()]}, ${eta.getDate()} ${months[eta.getMonth()]}`;

    setPlacedOrderId(orderId);
    setPlacedOrderEta(etaStr);
    setOrdersList((prev) => [
      {
        id: orderId,
        type: 'reward',
        title: rewardCartItems[0]?.name || 'Reward Item',
        brand: rewardCartItems[0]?.brand || 'Cikka Rewards',
        price: `${cost.toLocaleString('en-IN')} pts`,
        status: 'Redeemed',
        time: 'Just now',
      },
      ...prev,
    ]);

    setRewardCartItems([]);
    navigateTo('order-placed-success');
  };

  return (
    <SafeAreaProvider>
      <View style={styles.appWrapper}>
        <SafeAreaView style={styles.safeContainer} edges={['top']}>
          {/* Header (Hidden on onboarding/verification stack and home screen) */}
          {!currentScreen.startsWith('auth') &&
            currentScreen !== 'home' &&
            currentScreen !== 'payment-success' &&
            currentScreen !== 'upi-processing' &&
            currentScreen !== 'order-placed-success' && (
              <TopHeader
                totalCash={totalCash}
                totalPoints={totalPoints}
                onNotificationPress={() => navigateTo('notifications')}
                onProfilePress={() => navigateTo('profile')}
                onHomePress={() => setCurrentScreen('home')}
                onSavedCardsPress={() => navigateTo('saved-cards')}
              />
            )}

          {/* Core Navigation Controller views */}
          <View style={styles.viewContent}>
            <FadeInView key={currentScreen}>
              {currentScreen === 'splash' && (
                <View style={styles.splashContainer}>
                  <Image
                    source={require('../../assets/images/logo-glow.png')}
                    style={styles.splashLogo}
                    resizeMode="contain"
                  />
                  <Text style={styles.splashText}>CIKKA</Text>
                </View>
              )}

              {currentScreen === 'auth-mobile' && (
                <ScrollView contentContainerStyle={styles.authScrollContainer} keyboardShouldPersistTaps="handled">
                  {/* UPPER SECTION: full-width card + brand copy */}
                  <LinearGradient colors={['#7C3AED', '#4C1D95']} style={styles.authUpperSection}>
                    <Text style={styles.authUpperTag}>Cikka</Text>
                    <Text style={styles.authUpperTitle}>Your Credit Cards,{"\n"}Smarter.</Text>
                    <Text style={styles.authUpperDesc}>Pay bills, earn rewards & manage{"\n"}all your cards in one place.</Text>

                    {/* Full-width mock credit card */}
                    <View style={styles.authMockCard}>
                      <LinearGradient
                        colors={['#4C1D95', '#7C3AED', '#5B21B6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <View style={styles.authCardHeader}>
                        <View style={styles.authCardChip}>
                          <View style={styles.authCardChipInner} />
                        </View>
                        <CikkaIcon name="Wifi" color="rgba(255,255,255,0.55)" size={20} style={{ transform: [{ rotate: '90deg' }] }} />
                      </View>
                      <View style={{ marginVertical: 14 }}>
                        <Text style={styles.authCardLabel}>Credit Card Number</Text>
                        <Text style={styles.authCardNumber}>4321 2134 1167 9876</Text>
                      </View>
                      <View style={styles.authCardFooter}>
                        <View>
                          <Text style={styles.authCardFooterLabel}>Name</Text>
                          <Text style={styles.authCardFooterVal}>Sujal P</Text>
                        </View>
                        <View>
                          <Text style={styles.authCardFooterLabel}>Exp. Date</Text>
                          <Text style={styles.authCardFooterVal}>08/28</Text>
                        </View>
                        <CikkaIcon name="Circle" color="rgba(255,255,255,0.8)" size={32} />
                      </View>
                    </View>
                  </LinearGradient>

                  {/* BOTTOM FORM SHEET */}
                  <LinearGradient colors={['#161026', '#0A0810']} style={styles.authBottomForm}>
                    <View style={styles.authFormHandle} />
                    <Text style={styles.authFormHeading}>Welcome to Cikka</Text>
                    <Text style={styles.authFormSubtitle}>Enter your mobile number to begin</Text>

                    <Text style={styles.authInputLabel}>Mobile Number</Text>
                    <View style={styles.authMobileInputRow}>
                      <View style={styles.authMobilePrefix}>
                        <Text style={styles.authMobilePrefixText}>+91</Text>
                      </View>
                      <TextInput
                        style={styles.authMobileInput}
                        placeholder="98765 43210"
                        placeholderTextColor="rgba(255,255,255,0.22)"
                        keyboardType="numeric"
                        value={phoneInput}
                        onChangeText={setPhoneInput}
                      />
                    </View>

                    {/* Disclaimer check */}
                    <TouchableOpacity
                      style={styles.authCheckboxRow}
                      activeOpacity={0.8}
                      onPress={() => setTermsAccepted(!termsAccepted)}
                    >
                      <View style={[styles.authCheckbox, termsAccepted && styles.authCheckboxChecked]}>
                        {termsAccepted && <CikkaIcon name="Check" color="#fff" size={12} />}
                      </View>
                      <Text style={styles.authCheckboxText}>
                        Please allow Cikka to access your credit details from RBI-approved institutions.
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.primaryButton, { backgroundColor: '#7C3AED', shadowColor: '#7C3AED', shadowOpacity: 0.45, shadowRadius: 16 }]}
                      activeOpacity={0.8}
                      onPress={() => navigateTo('auth-otp')}
                    >
                      <Text style={styles.primaryButtonText}>Continue and Get OTP</Text>
                    </TouchableOpacity>

                    <Text style={styles.authFormFooterText}>
                      By continuing you agree to our{" "}
                      <Text style={styles.authFooterLink} onPress={() => Alert.alert('Terms', 'Cikka Terms of Service.')}>Terms & Conditions</Text>
                      {" "}and{" "}
                      <Text style={styles.authFooterLink} onPress={() => Alert.alert('Privacy', 'Cikka Privacy Policy.')}>Privacy Policy</Text>
                    </Text>
                  </LinearGradient>
                </ScrollView>
              )}

              {currentScreen === 'auth-otp' && (
                <View style={styles.authSimpleContainer}>
                  <TouchableOpacity style={styles.authBackButton} onPress={navigateBack}>
                    <CikkaIcon name="ArrowLeft" color="rgba(255,255,255,0.5)" size={16} />
                    <Text style={styles.authBackButtonText}>Back</Text>
                  </TouchableOpacity>
                  <Text style={styles.authFormHeading}>Verify Code</Text>
                  <Text style={styles.authFormSubtitle}>OTP sent to +91 {phoneInput || '98765 43210'}</Text>

                  <View style={styles.otpInputWrapper}>
                    <TextInput
                      style={styles.otpInputBox}
                      placeholder="••••"
                      placeholderTextColor="rgba(255,255,255,0.22)"
                      keyboardType="numeric"
                      secureTextEntry
                      value={otpInput}
                      onChangeText={(val) => {
                        setOtpInput(val);
                        if (val.length === 4) {
                          navigateTo('auth-pan');
                        }
                      }}
                      maxLength={4}
                    />
                  </View>

                  <Text style={styles.otpResendText}>
                    Didn't receive it?{" "}
                    <Text style={styles.otpResendLink} onPress={() => Alert.alert('OTP Sent', 'A new verification code has been sent to your number.')}>Resend OTP</Text>
                  </Text>

                  <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: '#7C3AED' }]}
                    activeOpacity={0.8}
                    onPress={() => navigateTo('auth-pan')}
                  >
                    <Text style={styles.primaryButtonText}>Verify & Proceed</Text>
                  </TouchableOpacity>
                </View>
              )}

              {currentScreen === 'auth-pan' && (
                <View style={styles.authSimpleContainer}>
                  <TouchableOpacity style={styles.authBackButton} onPress={navigateBack}>
                    <CikkaIcon name="ArrowLeft" color="rgba(255,255,255,0.5)" size={16} />
                    <Text style={styles.authBackButtonText}>Back</Text>
                  </TouchableOpacity>
                  <Text style={styles.authFormHeading}>Identity Check</Text>
                  <Text style={styles.authFormSubtitle}>Enter your PAN to fetch credit details</Text>

                  <Text style={styles.authInputLabel}>PAN Number</Text>
                  <TextInput
                    style={styles.authPanInput}
                    placeholder="ABCDE1234F"
                    placeholderTextColor="rgba(255,255,255,0.22)"
                    autoCapitalize="characters"
                    value={panInput}
                    onChangeText={setPanInput}
                    maxLength={10}
                  />
                  <Text style={styles.panHelperText}>Format: 5 letters + 4 digits + 1 letter</Text>

                  <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: '#7C3AED' }]}
                    activeOpacity={0.8}
                    onPress={handleVerificationStart}
                  >
                    <Text style={styles.primaryButtonText}>Fetch Details</Text>
                  </TouchableOpacity>
                </View>
              )}

              {currentScreen === 'auth-verify' && (
                <View style={styles.verifyScreenContainer}>
                  {/* Glowing shield circle */}
                  <View style={styles.verifyShieldBadgeContainer}>
                    <LinearGradient
                      colors={['#C084FC', '#EC4899']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.verifyShieldBadgeGradientBorder}
                    >
                      <View style={styles.verifyShieldBadgeInner}>
                        <CikkaIcon
                          name="Shield"
                          color="rgba(167, 139, 250, 0.4)"
                          size={38}
                          fill="rgba(109, 40, 217, 0.25)"
                        />
                        <View style={styles.verifyShieldCheckOverlay}>
                          <CikkaIcon name="Check" color="#A78BFA" size={16} />
                        </View>
                      </View>
                    </LinearGradient>
                  </View>

                  <Text style={styles.verifyScreenHeading}>Verifying Profile</Text>

                  <View style={styles.verifyStepsBox}>
                    {/* Step 1 */}
                    <View style={[styles.verifyStepRow, { opacity: verifyStep1 ? 1 : 0.25 }]}>
                      <View style={verifyStep1 ? styles.verifyStepIconCircleActive : styles.verifyStepIconCircleInactive}>
                        <CikkaIcon name="Check" color={verifyStep1 ? '#C084FC' : 'rgba(255,255,255,0.25)'} size={16} />
                      </View>
                      <View>
                        <Text style={styles.verifyStepTitle}>PAN Verified</Text>
                        <Text style={styles.verifyStepDesc}>Details fetched securely</Text>
                      </View>
                    </View>

                    {/* Step 2 */}
                    <View style={[styles.verifyStepRow, { opacity: verifyStep2 ? 1 : 0.25 }]}>
                      <View style={verifyStep2 ? styles.verifyStepIconSquareActive : styles.verifyStepIconSquareInactive}>
                        <CikkaIcon name="Database" color={verifyStep2 ? '#C084FC' : 'rgba(255,255,255,0.25)'} size={16} />
                      </View>
                      <View>
                        <Text style={styles.verifyStepTitle}>Credit Bureau</Text>
                        <Text style={styles.verifyStepDesc}>Connected seamlessly</Text>
                      </View>
                    </View>

                    {/* Step 3 */}
                    <View style={[styles.verifyStepRow, { opacity: verifyStep3 ? 1 : 0.25 }]}>
                      {verifyStep3 ? (
                        <View style={styles.verifyStepIconGradientWrapper}>
                          <LinearGradient
                            colors={['#7C3AED', '#4F46E5']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          <CikkaIcon name="UserCheck" color="#fff" size={18} />
                        </View>
                      ) : (
                        <View style={styles.verifyStepIconSquareInactive}>
                          <CikkaIcon name="UserCheck" color="rgba(255,255,255,0.25)" size={18} />
                        </View>
                      )}
                      <View>
                        <Text style={styles.verifyStepTitle}>User is Valid</Text>
                        <Text style={styles.verifyStepDesc}>Ready to proceed</Text>
                      </View>
                    </View>
                  </View>

                  {verifyBtnVisible && (
                    <TouchableOpacity
                      style={[styles.primaryButton, { backgroundColor: '#7C3AED', width: '100%', maxWidth: 320, alignSelf: 'center', borderRadius: 16 }]}
                      activeOpacity={0.8}
                      onPress={() => setCurrentScreen('home')}
                    >
                      <Text style={styles.primaryButtonText}>Enter the App</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

            {/* Main Tabs Container */}
            {currentScreen === 'home' && (
              <ScrollView contentContainerStyle={styles.homeScrollContent} showsVerticalScrollIndicator={false}>
                {/* 1. Custom Header greeting row */}
                <View style={styles.homeHeaderRow}>
                  <View>
                    <Text style={styles.homeGreetingText}>Good Morning,</Text>
                    <Text style={styles.homeUserNameText}>{userName.split(' ')[0]}</Text>
                  </View>
                  <View style={styles.homeHeaderRight}>
                    {/* Notification Bell */}
                    <TouchableOpacity onPress={() => navigateTo('notifications')} style={styles.homeHeaderCircleBtn} activeOpacity={0.8}>
                      <CikkaIcon name="Bell" size={18} color="#fff" />
                      <View style={styles.homeHeaderBadgeDot} />
                    </TouchableOpacity>

                    {/* Saved Cards / Wallet */}
                    <TouchableOpacity onPress={() => navigateTo('saved-cards')} style={styles.homeHeaderCircleBtn} activeOpacity={0.8}>
                      <CikkaIcon name="CreditCard" size={18} color="#fff" />
                    </TouchableOpacity>

                    {/* Profile Initials Badge */}
                    <TouchableOpacity onPress={() => navigateTo('profile')} style={styles.homeHeaderProfileBadge} activeOpacity={0.8}>
                      <Text style={styles.homeHeaderProfileInitials}>
                        {(() => {
                          const parts = userName.split(' ');
                          if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
                          return userName.slice(0, 2).toUpperCase();
                        })()}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 2. Balance pills row */}
                <View style={styles.homeHeaderPillsRow}>
                  {/* Cashback Pill */}
                  <TouchableOpacity style={styles.homeHeaderPill} activeOpacity={0.85} onPress={() => setCashbackModalVisible(true)}>
                    <CikkaIcon name="Wallet" size={14} color="#10B981" />
                    <Text style={styles.homeHeaderPillLabel}>Cashback</Text>
                    <Text style={styles.homeHeaderPillValue}>₹{totalCash.toLocaleString('en-IN')}</Text>
                  </TouchableOpacity>

                  {/* Points Pill */}
                  <TouchableOpacity style={styles.homeHeaderPill} activeOpacity={0.85} onPress={() => setCurrentScreen('rewards')}>
                    <CikkaIcon name="Sparkles" size={14} color="#A78BFA" />
                    <Text style={styles.homeHeaderPillLabel}>Points</Text>
                    <Text style={styles.homeHeaderPillValue}>{totalPoints.toLocaleString('en-IN')}</Text>
                  </TouchableOpacity>
                </View>

                {/* 3. Main Total Due Card (HDFC card card_1 details) */}
                {(() => {
                  const hdfcCard = savedCards.find(c => c.id === 'card_1') || savedCards[0];
                  return (
                    <GlassCard style={styles.homeTotalDueCard}>
                      <View style={styles.homeTotalDueLeft}>
                        {/* Days Left Badge */}
                        <View style={styles.daysLeftBadge}>
                          <View style={styles.daysLeftDot} />
                          <Text style={styles.daysLeftText}>
                            {typeof hdfcCard?.days === 'number' ? `${hdfcCard.days} DAYS LEFT` : hdfcCard?.days}
                          </Text>
                        </View>

                        <Text style={styles.totalDueLabel}>TOTAL DUE</Text>
                        <Text style={styles.totalDueValue}>₹{hdfcCard?.due?.toLocaleString('en-IN')}</Text>

                        <View style={styles.homeDueCardButtons}>
                          <TouchableOpacity
                            style={styles.payNowBtnContainer}
                            activeOpacity={0.8}
                            onPress={() => {
                              setSelectedCardId(hdfcCard?.id || 'card_1');
                              setCurrentScreen('pay');
                            }}
                          >
                            <CikkaIcon name="CreditCard" size={14} color="#fff" />
                            <Text style={styles.payNowBtnText}>Pay Now</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.scheduleBtnContainer}
                            activeOpacity={0.8}
                            onPress={() => Alert.alert('Schedule Payment', 'Autopay and scheduling options can be configured in your bank gateway.')}
                          >
                            <Text style={styles.scheduleBtnText}>Schedule</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Right side: overlapping credit cards */}
                      <View style={styles.homeOverlappingCardsContainer}>
                        {/* Under card (background card) */}
                        <View style={[styles.homeMiniCard, styles.homeMiniCardUnder]}>
                          <LinearGradient
                            colors={['#1e1b4b', '#312e81']}
                            style={StyleSheet.absoluteFill}
                          />
                        </View>

                        {/* Top card (foreground card) */}
                        <View style={[styles.homeMiniCard, styles.homeMiniCardTop]}>
                          <LinearGradient
                            colors={['#4C1D95', '#7C3AED']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          {/* Mastercard logo top right */}
                          <View style={styles.miniCardMastercard}>
                            <View style={[styles.mastercardCircle, { backgroundColor: '#EF4444' }]} />
                            <View style={[styles.mastercardCircle, { backgroundColor: '#F59E0B', marginLeft: -4 }]} />
                          </View>

                          {/* Last4 text bottom left */}
                          <Text style={styles.miniCardLast4}>•• {hdfcCard?.last4 || '4291'}</Text>
                        </View>
                      </View>
                    </GlassCard>
                  );
                })()}

                {/* 4. EXPLORE Section */}
                <Text style={styles.exploreSectionHeader}>EXPLORE</Text>

                <View style={styles.exploreList}>
                  {/* Explore Item 1: Cikka Pay */}
                  <TouchableOpacity
                    style={styles.exploreItemCard}
                    activeOpacity={0.8}
                    onPress={() => setCurrentScreen('pay')}
                  >
                    <View style={styles.exploreItemLeft}>
                      <LinearGradient
                        colors={['#8B5CF6', '#6D28D9']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.exploreIconBg}
                      >
                        <CikkaIcon name="CreditCard" color="#fff" size={20} />
                      </LinearGradient>
                      <View>
                        <Text style={styles.exploreItemTitle}>Cikka Pay</Text>
                        <Text style={styles.exploreItemDesc}>Pay bills & earn rewards</Text>
                      </View>
                    </View>
                    <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.25)" size={16} />
                  </TouchableOpacity>

                  {/* Explore Item 2: Cikka Mall */}
                  <TouchableOpacity
                    style={styles.exploreItemCard}
                    activeOpacity={0.8}
                    onPress={() => setCurrentScreen('mall')}
                  >
                    <View style={styles.exploreItemLeft}>
                      <LinearGradient
                        colors={['#EC4899', '#BE185D']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.exploreIconBg}
                      >
                        <CikkaIcon name="ShoppingBag" color="#fff" size={20} />
                      </LinearGradient>
                      <View>
                        <Text style={styles.exploreItemTitle}>Cikka Mall</Text>
                        <Text style={styles.exploreItemDesc}>Exclusive deals for you</Text>
                      </View>
                    </View>
                    <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.25)" size={16} />
                  </TouchableOpacity>

                  {/* Explore Item 3: Rewards Store */}
                  <TouchableOpacity
                    style={styles.exploreItemCard}
                    activeOpacity={0.8}
                    onPress={() => setCurrentScreen('rewards')}
                  >
                    <View style={styles.exploreItemLeft}>
                      <LinearGradient
                        colors={['#F59E0B', '#B45309']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.exploreIconBg}
                      >
                        <CikkaIcon name="Gift" color="#fff" size={20} />
                      </LinearGradient>
                      <View>
                        <Text style={styles.exploreItemTitle}>Rewards Store</Text>
                        <Text style={styles.exploreItemDesc}>Redeem your CI points</Text>
                      </View>
                    </View>
                    <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.25)" size={16} />
                  </TouchableOpacity>
                </View>

                {/* 5. Add New Card CTA Button */}
                <TouchableOpacity
                  style={styles.homeAddCardBtn}
                  activeOpacity={0.8}
                  onPress={() => navigateTo('add-card')}
                >
                  <CikkaIcon name="PlusCircle" color="#fff" size={16} />
                  <Text style={styles.homeAddCardBtnText}>Add New Card</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {currentScreen === 'pay' && (
              <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.payScreenHeader}>
                  <View>
                    <Text style={styles.sectionTitle}>Cikka Pay</Text>
                    <Text style={styles.sectionSubtitle}>Outstanding bills aggregate summary</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.layoutToggleBtn}
                    onPress={() => setCardLayoutHorizontal(!cardLayoutHorizontal)}
                  >
                    <CikkaIcon name={cardLayoutHorizontal ? 'CreditCard' : 'Columns'} color="#fff" size={18} />
                  </TouchableOpacity>
                </View>

                {/* Aggregate details */}
                <GlassCard style={styles.aggregateCard}>
                  <View style={styles.aggregateLeft}>
                    <Text style={styles.aggregateLabel}>Aggregate Dues</Text>
                    <Text style={styles.aggregateValue}>
                      ₹{savedCards.reduce((sum, c) => sum + (c.due || 0), 0).toLocaleString('en-IN')}.00
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.payAggregateBtn} onPress={() => setPaySheetVisible(true)}>
                    <Text style={styles.payNowText}>Pay All</Text>
                  </TouchableOpacity>
                </GlassCard>

                {/* Credit card list layout */}
                {savedCards.length === 0 ? (
                  <GlassCard style={styles.emptyCardContainer}>
                    <Text style={styles.emptyCardText}>No credit cards added yet.</Text>
                  </GlassCard>
                ) : cardLayoutHorizontal ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.cardCarousel}
                    snapToInterval={width * 0.72}
                    decelerationRate="fast"
                  >
                    {savedCards.map((card) => {
                      const isSelected = selectedCardId === card.id;
                      return (
                        <TouchableOpacity
                          key={card.id}
                          activeOpacity={0.9}
                          style={[
                            styles.creditCardContainer,
                            isSelected && styles.creditCardSelected,
                          ]}
                          onPress={() => setSelectedCardId(card.id)}
                        >
                          <LinearGradient
                            colors={card.theme}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          <View style={styles.creditCardInner}>
                            <View style={styles.cardRowHeader}>
                              <Text style={styles.cardBankName}>{card.bank}</Text>
                              <CikkaIcon name="Landmark" color="#fff" size={18} />
                            </View>
                            <View>
                              <Text style={styles.cardDueTitle}>Total Due</Text>
                              <Text style={styles.cardDueVal}>₹{card.due.toLocaleString('en-IN')}</Text>
                            </View>
                            <View style={styles.cardRowFooter}>
                              <Text style={styles.cardNumberText}>•••• {card.last4}</Text>
                              <Text style={styles.cardExpiryText}>{card.expiry}</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}

                    {/* Add card tile */}
                    <TouchableOpacity
                      style={styles.addCardCarouselTile}
                      activeOpacity={0.8}
                      onPress={() => navigateTo('add-card')}
                    >
                      <CikkaIcon name="Plus" color="#A78BFA" size={24} />
                      <Text style={styles.addCardTileText}>Add Card</Text>
                    </TouchableOpacity>
                  </ScrollView>
                ) : (
                  <View style={styles.cardListVertical}>
                    {savedCards.map((card) => {
                      const isSelected = selectedCardId === card.id;
                      return (
                        <TouchableOpacity
                          key={card.id}
                          activeOpacity={0.9}
                          style={[
                            styles.creditCardVertical,
                            isSelected && styles.creditCardSelected,
                          ]}
                          onPress={() => setSelectedCardId(card.id)}
                        >
                          <LinearGradient
                            colors={card.theme}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          <View style={styles.creditCardInner}>
                            <View style={styles.cardRowHeader}>
                              <Text style={styles.cardBankName}>{card.bank}</Text>
                              <Text style={styles.cardNumberText}>•••• {card.last4}</Text>
                            </View>
                            <View style={styles.cardRowFooter}>
                              <Text style={styles.cardDueValSmall}>₹{card.due.toLocaleString('en-IN')}</Text>
                              <Text style={styles.cardExpiryText}>Expires: {card.expiry}</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}

                    <TouchableOpacity
                      style={styles.addCardVerticalTile}
                      activeOpacity={0.8}
                      onPress={() => navigateTo('add-card')}
                    >
                      <CikkaIcon name="Plus" color="#A78BFA" size={20} />
                      <Text style={styles.addCardTileText}>Add New Credit Card</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Bill payment CTA */}
                {savedCards.length > 0 && (
                  <TouchableOpacity
                    style={[styles.primaryButton, { marginTop: 24 }]}
                    activeOpacity={0.8}
                    onPress={() => setPaySheetVisible(true)}
                  >
                    <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                      <Text style={styles.primaryButtonText}>Pay Current Card Bill</Text>
                      <CikkaIcon name="ArrowRight" color="#fff" size={16} />
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}

            {currentScreen === 'add-card' && (
              <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Add Credit Card</Text>
                <Text style={styles.sectionSubtitle}>Supports Visa, Mastercard, RuPay cards</Text>

                {/* Simulated preview card */}
                <View style={[styles.creditCardContainer, { alignSelf: 'center', marginVertical: 20 }]}>
                  <LinearGradient
                    colors={['#1e1b4b', '#3b0764']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.creditCardInner}>
                    <View style={styles.cardRowHeader}>
                      <Text style={styles.cardBankName}>{newCardBank || 'AXIS Bank'}</Text>
                      <CikkaIcon name="Landmark" color="#fff" size={18} />
                    </View>
                    <View>
                      <Text style={styles.cardDueTitle}>Card Number</Text>
                      <Text style={styles.cardDueValSmall}>
                        {newCardNumber ? `•••• •••• •••• ${newCardNumber.slice(-4)}` : '•••• •••• •••• ••••'}
                      </Text>
                    </View>
                    <View style={styles.cardRowFooter}>
                      <Text style={styles.cardNumberText}>{newCardHolder || 'SUJAL P'}</Text>
                      <Text style={styles.cardExpiryText}>{newCardExpiry || 'MM/YY'}</Text>
                    </View>
                  </View>
                </View>

                {/* Input Fields */}
                <GlassCard style={styles.formCard}>
                  <Text style={styles.inputLabel}>Bank Name</Text>
                  <View style={styles.inputWrapper}>
                    <CikkaIcon name="Landmark" color="#A78BFA" size={16} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="e.g. HDFC Bank, AXIS Bank"
                      placeholderTextColor="#4B5563"
                      value={newCardBank}
                      onChangeText={setNewCardBank}
                    />
                  </View>

                  <Text style={styles.inputLabel}>Card Number</Text>
                  <View style={styles.inputWrapper}>
                    <CikkaIcon name="CreditCard" color="#A78BFA" size={16} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="4321 9081 1209 4321"
                      placeholderTextColor="#4B5563"
                      keyboardType="numeric"
                      value={newCardNumber}
                      onChangeText={setNewCardNumber}
                      maxLength={16}
                    />
                  </View>

                  <View style={styles.formRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.inputLabel}>Expiry Date</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          style={styles.textInput}
                          placeholder="MM/YY"
                          placeholderTextColor="#4B5563"
                          value={newCardExpiry}
                          onChangeText={setNewCardExpiry}
                          maxLength={5}
                        />
                      </View>
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.inputLabel}>Card Holder</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          style={styles.textInput}
                          placeholder="SUJAL P"
                          placeholderTextColor="#4B5563"
                          value={newCardHolder}
                          onChangeText={setNewCardHolder}
                        />
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity style={[styles.primaryButton, { marginTop: 16 }]} onPress={handleAddCard}>
                    <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                      <Text style={styles.primaryButtonText}>Save and Add Card</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </GlassCard>
              </ScrollView>
            )}

            {currentScreen === 'saved-cards' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Saved Credit Cards</Text>
                <Text style={styles.sectionSubtitle}>Verify credentials and due periods</Text>

                <View style={styles.cardListVertical}>
                  {savedCards.map((card) => (
                    <TouchableOpacity
                      key={card.id}
                      style={styles.savedCardRow}
                      onPress={() => {
                        setDetailCard(card);
                        setCardDetailsModalVisible(true);
                      }}
                    >
                      <LinearGradient
                        colors={card.theme}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <View style={styles.creditCardInner}>
                        <View style={styles.cardRowHeader}>
                          <Text style={styles.cardBankName}>{card.bank}</Text>
                          <CikkaIcon name="Landmark" color="#fff" size={18} />
                        </View>
                        <View style={styles.cardRowFooter}>
                          <Text style={styles.cardNumberText}>•••• •••• •••• {card.last4}</Text>
                          <Text style={styles.cardExpiryText}>{card.expiry}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}

            {currentScreen === 'mall' && (
              <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Search & Cart Header */}
                <View style={styles.mallHeaderRow}>
                  <Text style={styles.sectionTitle}>Cikka Mall</Text>
                  <TouchableOpacity style={styles.cartIconWrapper} onPress={() => navigateTo('mall-cart')}>
                    <CikkaIcon name="ShoppingCart" color="#fff" size={20} />
                    {mallCart.length > 0 && (
                      <View style={styles.cartBadgeCount}>
                        <Text style={styles.cartBadgeText}>
                          {mallCart.reduce((sum, item) => sum + item.qty, 0)}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Categories */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesSlider}>
                  {['All', 'Apparel', 'Electronics', 'Footwear'].map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryPill,
                        selectedMallCategory === cat && styles.categoryPillActive,
                      ]}
                      onPress={() => setSelectedMallCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          selectedMallCategory === cat && styles.categoryPillTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Product Grid */}
                <Text style={styles.gridHeading}>Featured Deals</Text>
                <View style={styles.productsGrid}>
                  {mallProducts
                    .filter((p) => selectedMallCategory === 'All' || p.category === selectedMallCategory)
                    .map((prod, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.productCard}
                        activeOpacity={0.9}
                        onPress={() => {
                          setSelectedProduct(prod);
                          navigateTo('mall-product');
                        }}
                      >
                        <Image source={{ uri: prod.imageUrl }} style={styles.productImage} />
                        <View style={styles.productCardBody}>
                          <Text style={styles.productBrand}>{prod.brand}</Text>
                          <Text style={styles.productName} numberOfLines={1}>
                            {prod.name}
                          </Text>
                          <View style={styles.productCardFooter}>
                            <Text style={styles.productPrice}>₹{prod.price.toLocaleString('en-IN')}</Text>
                            <View style={styles.ratingRow}>
                              <CikkaIcon name="Star" color="#EAB308" size={11} />
                              <Text style={styles.ratingText}>{prod.rating}</Text>
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    ))}
                </View>
              </ScrollView>
            )}

            {currentScreen === 'mall-product' && selectedProduct && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Image source={{ uri: selectedProduct.imageUrl }} style={styles.productDetailImg} />

                <GlassCard style={styles.productDetailCard}>
                  <Text style={styles.productDetailBrand}>{selectedProduct.brand}</Text>
                  <Text style={styles.productDetailName}>{selectedProduct.name}</Text>

                  <View style={styles.detailRatingRow}>
                    <View style={styles.ratingPill}>
                      <CikkaIcon name="Star" color="#EAB308" size={13} />
                      <Text style={styles.ratingPillText}>{selectedProduct.rating}</Text>
                    </View>
                    <Text style={styles.reviewsCountText}>({selectedProduct.reviewsCount} Reviews)</Text>
                  </View>

                  <Text style={styles.productPriceDetail}>₹{selectedProduct.price.toLocaleString('en-IN')}</Text>
                  <Text style={styles.productDescription}>{selectedProduct.description}</Text>

                  <TouchableOpacity
                    style={[styles.primaryButton, { marginTop: 16 }]}
                    onPress={() => handleAddToMallCart(selectedProduct)}
                  >
                    <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                      <CikkaIcon name="ShoppingCart" color="#fff" size={16} style={{ marginRight: 8 }} />
                      <Text style={styles.primaryButtonText}>Add To Cart</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </GlassCard>
              </ScrollView>
            )}

            {currentScreen === 'mall-cart' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Shopping Cart</Text>

                {mallCart.length === 0 ? (
                  <GlassCard style={styles.emptyCardContainer}>
                    <CikkaIcon name="ShoppingCart" color="#374151" size={42} style={{ marginBottom: 12 }} />
                    <Text style={styles.emptyCardText}>Your cart is empty.</Text>
                  </GlassCard>
                ) : (
                  <View>
                    {/* Cart Items List */}
                    <View style={styles.cartItemsList}>
                      {mallCart.map((item, index) => (
                        <GlassCard key={index} style={styles.cartItemRow}>
                          <Image source={{ uri: item.imageUrl }} style={styles.cartItemImg} />
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.productBrand}>{item.brand}</Text>
                            <Text style={styles.productName}>{item.name}</Text>
                            <Text style={styles.productPrice}>₹{item.price.toLocaleString('en-IN')}</Text>
                          </View>
                          <View style={styles.qtyControlRow}>
                            <TouchableOpacity
                              style={styles.qtyBtn}
                              onPress={() => updateMallCartQty(item.name, -1)}
                            >
                              <Text style={styles.qtyBtnText}>-</Text>
                            </TouchableOpacity>
                            <Text style={styles.qtyText}>{item.qty}</Text>
                            <TouchableOpacity
                              style={styles.qtyBtn}
                              onPress={() => updateMallCartQty(item.name, 1)}
                            >
                              <Text style={styles.qtyBtnText}>+</Text>
                            </TouchableOpacity>
                          </View>
                        </GlassCard>
                      ))}
                    </View>

                    {/* Options Panel */}
                    <GlassCard style={styles.checkoutOptionsCard}>
                      <Text style={styles.optionsTitle}>Delivery Options</Text>
                      <View style={styles.pincodeRow}>
                        <CikkaIcon name="MapPin" color="#A78BFA" size={16} />
                        <TextInput
                          style={styles.pincodeInput}
                          placeholder="Pincode"
                          placeholderTextColor="#4B5563"
                          keyboardType="numeric"
                          value={pincode}
                          onChangeText={setPincode}
                        />
                      </View>

                      {/* Delivery Mode */}
                      <TouchableOpacity
                        style={styles.deliveryModeRow}
                        onPress={() => setExpressDelivery(!expressDelivery)}
                      >
                        <View style={styles.deliveryModeLeft}>
                          <CikkaIcon name="Truck" color="#fff" size={16} />
                          <View style={{ marginLeft: 8 }}>
                            <Text style={styles.deliveryModeTitle}>Express Courier</Text>
                            <Text style={styles.deliveryModeSubtitle}>Guaranteed inside 24 hours</Text>
                          </View>
                        </View>
                        <View style={styles.deliveryModeRight}>
                          <Text style={styles.deliveryModePrice}>+₹50</Text>
                          <View style={[styles.checkbox, expressDelivery && styles.checkboxChecked]}>
                            {expressDelivery && <CikkaIcon name="Check" color="#000" size={10} />}
                          </View>
                        </View>
                      </TouchableOpacity>

                      {/* Points coupon redeemer */}
                      <View style={styles.divider} />
                      <TouchableOpacity
                        style={styles.deliveryModeRow}
                        onPress={() => setRedeemPointsActive(!redeemPointsActive)}
                      >
                        <View style={styles.deliveryModeLeft}>
                          <CikkaIcon name="Sparkles" color="#EAB308" size={16} />
                          <View style={{ marginLeft: 8 }}>
                            <Text style={styles.deliveryModeTitle}>Redeem 1,000 CI Points</Text>
                            <Text style={styles.deliveryModeSubtitle}>Get instant ₹200 discount coupon</Text>
                          </View>
                        </View>
                        <View style={styles.deliveryModeRight}>
                          <Text style={[styles.deliveryModePrice, { color: '#10B981' }]}>-₹200</Text>
                          <View style={[styles.checkbox, redeemPointsActive && styles.checkboxChecked]}>
                            {redeemPointsActive && <CikkaIcon name="Check" color="#000" size={10} />}
                          </View>
                        </View>
                      </TouchableOpacity>
                    </GlassCard>

                    {/* Summary Bill */}
                    <GlassCard style={styles.summaryBillCard}>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryTextLabel}>Subtotal</Text>
                        <Text style={styles.summaryTextVal}>₹{getMallCartSubtotal().toLocaleString('en-IN')}</Text>
                      </View>
                      {redeemPointsActive && (
                        <View style={styles.summaryRow}>
                          <Text style={styles.summaryTextLabel}>Discount</Text>
                          <Text style={[styles.summaryTextVal, { color: '#10B981' }]}>-₹200</Text>
                        </View>
                      )}
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryTextLabel}>Delivery Fee</Text>
                        <Text style={styles.summaryTextVal}>{expressDelivery ? '₹50' : 'FREE'}</Text>
                      </View>
                      <View style={styles.divider} />
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryGrandLabel}>Grand Total</Text>
                        <Text style={styles.summaryGrandVal}>₹{getMallCartGrandTotal().toLocaleString('en-IN')}</Text>
                      </View>
                    </GlassCard>

                    <TouchableOpacity style={styles.primaryButton} onPress={handlePlaceMallOrder}>
                      <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                        <Text style={styles.primaryButtonText}>Checkout & Pay</Text>
                        <CikkaIcon name="ChevronRight" color="#fff" size={16} />
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            )}

            {currentScreen === 'rewards' && (
              <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Rewards Header */}
                <View style={styles.mallHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>Rewards Store</Text>
                    <Text style={styles.sectionSubtitle}>Redeem premium vouchers using points</Text>
                  </View>
                  <TouchableOpacity style={styles.cartIconWrapper} onPress={() => navigateTo('reward-cart')}>
                    <CikkaIcon name="ShoppingCart" color="#fff" size={20} />
                    {rewardCartItems.length > 0 && (
                      <View style={styles.cartBadgeCount}>
                        <Text style={styles.cartBadgeText}>{rewardCartItems.length}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Point Balance */}
                <GlassCard style={styles.pointsBarCard}>
                  <View style={styles.pointsBarLeft}>
                    <CikkaIcon name="Sparkles" color="#EAB308" size={18} />
                    <Text style={styles.pointsBarLabel}>Your CI Balance</Text>
                  </View>
                  <Text style={styles.pointsBarVal}>{totalPoints.toLocaleString('en-IN')} pts</Text>
                </GlassCard>

                {/* Search input */}
                <View style={styles.searchBar}>
                  <CikkaIcon name="Search" color="#4B5563" size={16} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search rewards..."
                    placeholderTextColor="#4B5563"
                    value={rewardsSearchQuery}
                    onChangeText={setRewardsSearchQuery}
                  />
                </View>

                {/* Categories */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesSlider}>
                  {['All', 'Electronics', 'Vouchers', 'Subscriptions'].map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryPill,
                        selectedRewardCategory === cat && styles.categoryPillActive,
                      ]}
                      onPress={() => setSelectedRewardCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          selectedRewardCategory === cat && styles.categoryPillTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Rewards Grid */}
                <View style={styles.productsGrid}>
                  {rewardProducts
                    .filter((p) => selectedRewardCategory === 'All' || p.cat === selectedRewardCategory)
                    .filter(
                      (p) =>
                        rewardsSearchQuery === '' ||
                        p.name.toLowerCase().includes(rewardsSearchQuery.toLowerCase()) ||
                        p.brand.toLowerCase().includes(rewardsSearchQuery.toLowerCase())
                    )
                    .map((prod, idx) => {
                      const isWished = rewardWishlist.includes(prod.name);
                      return (
                        <TouchableOpacity
                          key={idx}
                          style={styles.productCard}
                          activeOpacity={0.9}
                          onPress={() => {
                            setSelectedProduct(prod);
                            navigateTo('reward-product');
                          }}
                        >
                          <View style={styles.rewardImagePlaceholder}>
                            <CikkaIcon name={prod.icon} color="rgba(255,255,255,0.2)" size={42} />
                          </View>
                          <View style={styles.productCardBody}>
                            <View style={styles.brandRow}>
                              <Text style={styles.productBrand}>{prod.brand}</Text>
                              <TouchableOpacity onPress={() => handleToggleRewardWish(prod.name)}>
                                <CikkaIcon
                                  name={isWished ? 'Heart' : 'Heart'}
                                  color={isWished ? '#EF4444' : '#4B5563'}
                                  size={13}
                                />
                              </TouchableOpacity>
                            </View>
                            <Text style={styles.productName} numberOfLines={1}>
                              {prod.name}
                            </Text>
                            <Text style={styles.pointsText}>{prod.pts} pts</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                </View>
              </ScrollView>
            )}

            {currentScreen === 'reward-product' && selectedProduct && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <View style={styles.rewardProductDetailImg}>
                  <CikkaIcon name={selectedProduct.icon} color="#A78BFA" size={72} />
                </View>

                <GlassCard style={styles.productDetailCard}>
                  <Text style={styles.productDetailBrand}>{selectedProduct.brand}</Text>
                  <Text style={styles.productDetailName}>{selectedProduct.name}</Text>

                  <Text style={styles.rewardPointsDetail}>{selectedProduct.pts} pts</Text>

                  {/* Calculations */}
                  <View style={styles.rewardCalcs}>
                    <View style={styles.calcRow}>
                      <Text style={styles.calcLabel}>Current Balance</Text>
                      <Text style={styles.calcValue}>{totalPoints.toLocaleString('en-IN')} pts</Text>
                    </View>
                    <View style={styles.calcRow}>
                      <Text style={styles.calcLabel}>Points Cost</Text>
                      <Text style={[styles.calcValue, { color: '#EF4444' }]}>-{selectedProduct.pts} pts</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.calcRow}>
                      <Text style={styles.calcLabel}>Remaining Balance</Text>
                      <Text style={[styles.calcValue, { color: '#10B981' }]}>
                        {(
                          totalPoints - parseInt(selectedProduct.pts.replace(/,/g, ''))
                        ).toLocaleString('en-IN')}{' '}
                        pts
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, { marginTop: 16 }]}
                    onPress={() => handleAddToRewardCart(selectedProduct)}
                  >
                    <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                      <CikkaIcon name="ShoppingCart" color="#fff" size={16} style={{ marginRight: 8 }} />
                      <Text style={styles.primaryButtonText}>Add To C-Cart</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </GlassCard>
              </ScrollView>
            )}

            {currentScreen === 'reward-cart' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Cikka Reward Cart</Text>

                {rewardCartItems.length === 0 ? (
                  <GlassCard style={styles.emptyCardContainer}>
                    <CikkaIcon name="Gift" color="#374151" size={42} style={{ marginBottom: 12 }} />
                    <Text style={styles.emptyCardText}>Your rewards cart is empty.</Text>
                  </GlassCard>
                ) : (
                  <View>
                    <View style={styles.cartItemsList}>
                      {rewardCartItems.map((item, index) => (
                        <GlassCard key={index} style={styles.cartItemRow}>
                          <View style={styles.cartItemIconPlaceholder}>
                            <CikkaIcon name={item.icon} color="#A78BFA" size={24} />
                          </View>
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.productBrand}>{item.brand}</Text>
                            <Text style={styles.productName}>{item.name}</Text>
                            <Text style={styles.pointsText}>{item.pts} pts</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() =>
                              setRewardCartItems((prev) => prev.filter((i) => i.name !== item.name))
                            }
                          >
                            <CikkaIcon name="Trash2" color="#EF4444" size={16} />
                          </TouchableOpacity>
                        </GlassCard>
                      ))}
                    </View>

                    {/* Cost summary card */}
                    <GlassCard style={styles.summaryBillCard}>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryTextLabel}>Total Points Required</Text>
                        <Text style={styles.summaryPointsVal}>{getRewardCartTotalPoints().toLocaleString('en-IN')} pts</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryTextLabel}>Your Balance</Text>
                        <Text style={styles.summaryTextVal}>{totalPoints.toLocaleString('en-IN')} pts</Text>
                      </View>
                      <View style={styles.divider} />
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryGrandLabel}>Remaining Balance</Text>
                        <Text style={[styles.summaryGrandVal, { color: '#10B981' }]}>
                          {(totalPoints - getRewardCartTotalPoints()).toLocaleString('en-IN')} pts
                        </Text>
                      </View>
                    </GlassCard>

                    <TouchableOpacity style={styles.primaryButton} onPress={handlePlaceRewardOrder}>
                      <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                        <Text style={styles.primaryButtonText}>Claim Rewards</Text>
                        <CikkaIcon name="Check" color="#fff" size={16} />
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            )}

            {currentScreen === 'notifications' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Notifications</Text>
                <Text style={styles.sectionSubtitle}>Recent updates on bills, points, and redemptions</Text>

                <View style={styles.notificationList}>
                  {notifications.map((n) => (
                    <GlassCard key={n.id} style={styles.notificationCard}>
                      <View style={styles.notifHeader}>
                        <Text style={styles.notifTitle}>{n.title}</Text>
                        <Text style={styles.notifTime}>{n.time}</Text>
                      </View>
                      <Text style={styles.notifDesc}>{n.desc}</Text>
                    </GlassCard>
                  ))}
                </View>
              </ScrollView>
            )}

            {currentScreen === 'orders' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Order History</Text>
                <Text style={styles.sectionSubtitle}>Track physical delivery or gift coupon codes</Text>

                <View style={styles.notificationList}>
                  {ordersList.map((o, idx) => (
                    <GlassCard key={idx} style={styles.notificationCard}>
                      <View style={styles.notifHeader}>
                        <Text style={styles.notifTitle}>{o.title}</Text>
                        <Text style={styles.notifTime}>{o.time}</Text>
                      </View>
                      <Text style={styles.notifDesc}>
                        Brand: {o.brand} • Amount: {o.price}
                      </Text>
                      <View style={styles.orderFooter}>
                        <Text style={styles.orderIdText}>ID: #{o.id}</Text>
                        <View style={styles.orderStatusPill}>
                          <Text style={styles.orderStatusText}>{o.status}</Text>
                        </View>
                      </View>
                    </GlassCard>
                  ))}
                </View>
              </ScrollView>
            )}

            {currentScreen === 'profile' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
                  <CikkaIcon name="ArrowLeft" color="#A78BFA" size={18} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <GlassCard style={styles.profileHeaderCard}>
                  <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80' }}
                    style={styles.profileImgBig}
                  />
                  <Text style={styles.profileNameText}>{userName}</Text>
                  <Text style={styles.profileEmailText}>sujal.p@cikka.finance</Text>

                  <View style={[styles.kycBadge, { alignSelf: 'center', marginTop: 12 }]}>
                    <CikkaIcon name="CheckCircle" color="#10B981" size={12} />
                    <Text style={styles.kycText}>Level 2 KYC Activated</Text>
                  </View>
                </GlassCard>

                {/* Profile menu links */}
                <View style={styles.profileMenuContainer}>
                  <TouchableOpacity style={styles.profileMenuItem} onPress={() => navigateTo('saved-cards')}>
                    <View style={styles.menuLeft}>
                      <CikkaIcon name="CreditCard" color="#A78BFA" size={16} />
                      <Text style={styles.menuLabel}>Saved Credit Cards</Text>
                    </View>
                    <CikkaIcon name="ChevronRight" color="#4B5563" size={16} />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.profileMenuItem} onPress={() => navigateTo('orders')}>
                    <View style={styles.menuLeft}>
                      <CikkaIcon name="History" color="#A78BFA" size={16} />
                      <Text style={styles.menuLabel}>My Orders & Redemptions</Text>
                    </View>
                    <CikkaIcon name="ChevronRight" color="#4B5563" size={16} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.profileMenuItem}
                    onPress={() => {
                      setPhoneInput('');
                      setOtpInput('');
                      setPanInput('');
                      setCurrentScreen('auth-mobile');
                    }}
                  >
                    <View style={styles.menuLeft}>
                      <CikkaIcon name="LogOut" color="#EF4444" size={16} />
                      <Text style={[styles.menuLabel, { color: '#EF4444' }]}>Logout</Text>
                    </View>
                    <CikkaIcon name="ChevronRight" color="#4B5563" size={16} />
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}

            {/* UPI Processing View */}
            {currentScreen === 'upi-processing' && (
              <View style={styles.centeredView}>
                <ActivityIndicator size="large" color="#8B5CF6" style={{ marginBottom: 24 }} />
                <CikkaIcon name={upiStatusIcon} color="#A78BFA" size={48} />
                <Text style={styles.verifyTitle}>{upiStatusTitle}</Text>
                <Text style={styles.verifyDesc}>{upiStatusDesc}</Text>
              </View>
            )}

            {/* Payment success feedback */}
            {currentScreen === 'payment-success' && (
              <View style={styles.centeredView}>
                <View style={styles.successIconWrapper}>
                  <CikkaIcon name="CheckCircle" color="#10B981" size={72} />
                </View>
                <Text style={styles.verifyTitle}>Payment Successful!</Text>
                <Text style={styles.verifyDesc}>Your card bill payment has been successfully completed.</Text>

                <GlassCard style={styles.rewardsClaimCard}>
                  <Text style={styles.rewardCardHeading}>rewards earned</Text>
                  <View style={styles.earnedRewardsRow}>
                    <View style={styles.earnedRewardItem}>
                      <Text style={styles.earnedRewardVal}>₹{earnedCash}</Text>
                      <Text style={styles.earnedRewardLabel}>Cashback</Text>
                    </View>
                    <View style={styles.verticalDivider} />
                    <View style={styles.earnedRewardItem}>
                      <Text style={[styles.earnedRewardVal, { color: '#EAB308' }]}>+{earnedPoints}</Text>
                      <Text style={styles.earnedRewardLabel}>CI Points</Text>
                    </View>
                  </View>
                </GlassCard>

                <TouchableOpacity
                  style={[styles.primaryButton, { width: 220, marginTop: 24 }]}
                  onPress={() => setCurrentScreen('home')}
                >
                  <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                    <Text style={styles.primaryButtonText}>Claim Rewards</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {/* Order placed success */}
            {currentScreen === 'order-placed-success' && (
              <View style={styles.centeredView}>
                <View style={styles.successIconWrapper}>
                  <CikkaIcon name="CheckCircle" color="#10B981" size={72} />
                </View>
                <Text style={styles.verifyTitle}>Order Placed!</Text>
                <Text style={styles.verifyDesc}>{placedOrderEta}</Text>

                <GlassCard style={styles.orderDetailsPill}>
                  <Text style={styles.orderIdTextCenter}>Order Reference: {placedOrderId}</Text>
                </GlassCard>

                <TouchableOpacity
                  style={[styles.primaryButton, { width: 220, marginTop: 24 }]}
                  onPress={() => setCurrentScreen('home')}
                >
                  <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                    <Text style={styles.primaryButtonText}>Go to Dashboard</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
            </FadeInView>
          </View>

          {/* Bottom Navigation (Hidden on auth stack or full overlays) */}
          {!currentScreen.startsWith('auth') &&
            currentScreen !== 'payment-success' &&
            currentScreen !== 'upi-processing' &&
            currentScreen !== 'order-placed-success' && (
              <BottomTabBar
                activeTab={
                  ['home', 'pay', 'mall', 'rewards'].includes(currentScreen) ? currentScreen : 'home'
                }
                onTabPress={(tab) => setCurrentScreen(tab)}
              />
            )}
        </SafeAreaView>

        {/* Modal: Cashback withdrawal */}
        <Modal
          visible={cashbackModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setCashbackModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContentSheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Withdraw Cashback</Text>
                <TouchableOpacity onPress={() => setCashbackModalVisible(false)}>
                  <CikkaIcon name="X" color="#fff" size={20} />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Enter Amount to Transfer</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={withdrawAmount}
                  onChangeText={setWithdrawAmount}
                />
              </View>
              <Text style={styles.inputHelper}>
                Max withdrawable amount: ₹{totalCash.toLocaleString('en-IN')}
              </Text>

              <TouchableOpacity style={styles.primaryButton} onPress={handleCashbackWithdrawal}>
                <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                  <Text style={styles.primaryButtonText}>Withdraw to Bank Account</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Modal: Saved Card Details */}
        <Modal
          visible={cardDetailsModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setCardDetailsModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContentSheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Credit Card Settings</Text>
                <TouchableOpacity onPress={() => setCardDetailsModalVisible(false)}>
                  <CikkaIcon name="X" color="#fff" size={20} />
                </TouchableOpacity>
              </View>

              {detailCard && (
                <View>
                  <View style={[styles.creditCardContainer, { alignSelf: 'center', marginVertical: 16 }]}>
                    <LinearGradient
                      colors={detailCard.theme}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.creditCardInner}>
                      <View style={styles.cardRowHeader}>
                        <Text style={styles.cardBankName}>{detailCard.bank}</Text>
                        <CikkaIcon name="Landmark" color="#fff" size={18} />
                      </View>
                      <View>
                        <Text style={styles.cardDueTitle}>Outstanding Due</Text>
                        <Text style={styles.cardDueValSmall}>₹{detailCard.due.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.cardRowFooter}>
                        <Text style={styles.cardNumberText}>•••• •••• •••• {detailCard.last4}</Text>
                        <Text style={styles.cardExpiryText}>{detailCard.expiry}</Text>
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: '#EF4444' }]}
                    onPress={() => handleRemoveCard(detailCard.id)}
                  >
                    <View style={styles.primaryButtonGradient}>
                      <CikkaIcon name="Trash2" color="#fff" size={16} style={{ marginRight: 8 }} />
                      <Text style={styles.primaryButtonText}>Remove Card</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>

        {/* Modal: Bill Payment Options Bottom Sheet */}
        <Modal
          visible={paySheetVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setPaySheetVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContentSheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Payment Options</Text>
                <TouchableOpacity onPress={() => setPaySheetVisible(false)}>
                  <CikkaIcon name="X" color="#fff" size={20} />
                </TouchableOpacity>
              </View>

              {/* Pay Mode Selection */}
              <Text style={styles.inputLabel}>Select Amount to Pay</Text>
              <View style={styles.payOptionRow}>
                <TouchableOpacity
                  style={[styles.payAmtBtn, payAmountType === 'total' && styles.payAmtBtnActive]}
                  onPress={() => setPayAmountType('total')}
                >
                  <Text style={styles.payAmtBtnLabel}>Total Due</Text>
                  <Text style={styles.payAmtBtnVal}>
                    ₹{getSelectedCard()?.due.toLocaleString('en-IN') || 0}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.payAmtBtn, payAmountType === 'min' && styles.payAmtBtnActive]}
                  onPress={() => setPayAmountType('min')}
                >
                  <Text style={styles.payAmtBtnLabel}>Min Due</Text>
                  <Text style={styles.payAmtBtnVal}>
                    ₹{Math.round((getSelectedCard()?.due || 0) * 0.05).toLocaleString('en-IN')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.payAmtBtn, payAmountType === 'custom' && styles.payAmtBtnActive]}
                  onPress={() => setPayAmountType('custom')}
                >
                  <Text style={styles.payAmtBtnLabel}>Custom</Text>
                  <Text style={styles.payAmtBtnVal}>Specify</Text>
                </TouchableOpacity>
              </View>

              {payAmountType === 'custom' && (
                <View style={[styles.inputWrapper, { marginTop: 12 }]}>
                  <Text style={styles.currencySymbol}>₹</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    placeholder="Enter amount"
                    placeholderTextColor="#4B5563"
                    value={customPayAmount}
                    onChangeText={setCustomPayAmount}
                  />
                </View>
              )}

              {/* UPI Option */}
              <Text style={[styles.inputLabel, { marginTop: 20 }]}>Pay via UPI App</Text>

              <TouchableOpacity
                style={[styles.upiAppRow, selectedUpiApp === 'gpay' && styles.upiAppRowActive]}
                onPress={() => setSelectedUpiApp('gpay')}
              >
                <CikkaIcon name="Smartphone" color="#A78BFA" size={18} />
                <Text style={styles.upiAppName}>Google Pay</Text>
                <View style={[styles.radioBtn, selectedUpiApp === 'gpay' && styles.radioBtnActive]}>
                  {selectedUpiApp === 'gpay' && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.upiAppRow, selectedUpiApp === 'phonepe' && styles.upiAppRowActive]}
                onPress={() => setSelectedUpiApp('phonepe')}
              >
                <CikkaIcon name="Smartphone" color="#A78BFA" size={18} />
                <Text style={styles.upiAppName}>PhonePe</Text>
                <View style={[styles.radioBtn, selectedUpiApp === 'phonepe' && styles.radioBtnActive]}>
                  {selectedUpiApp === 'phonepe' && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>

              {/* Confirm Pay CTA */}
              <TouchableOpacity
                style={[styles.primaryButton, { marginTop: 24 }]}
                onPress={handleProcessPayment}
              >
                <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.primaryButtonGradient}>
                  <Text style={styles.primaryButtonText}>
                    Proceed to Pay ₹{getPayAmount().toLocaleString('en-IN')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appWrapper: {
    flex: 1,
    backgroundColor: '#09090E',
  },
  safeContainer: {
    flex: 1,
  },
  viewContent: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  splashContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  splashLogo: {
    width: 110,
    height: 110,
    borderRadius: 22,
    marginBottom: 16,
  },
  splashText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#D8B4FE',
    letterSpacing: 8,
    fontFamily: Platform.OS === 'ios' ? 'Poppins-Medium' : 'sans-serif-medium',
  },
  authScrollContainer: {
    flexGrow: 1,
    backgroundColor: '#0A0810',
  },
  authUpperSection: {
    paddingTop: 48,
    paddingHorizontal: 24,
    paddingBottom: 40,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: 'flex-start',
  },
  authUpperTag: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(167, 139, 250, 0.8)',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  authUpperTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.8,
    lineHeight: 32,
    marginBottom: 8,
  },
  authUpperDesc: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.45)',
    lineHeight: 18,
    marginBottom: 28,
  },
  authMockCard: {
    width: '100%',
    height: 172,
    borderRadius: 20,
    padding: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  authCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authCardChip: {
    width: 38,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    padding: 4,
  },
  authCardChipInner: {
    flex: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  authCardLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.4)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  authCardNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 2,
  },
  authCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authCardFooterLabel: {
    fontSize: 7,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.4)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  authCardFooterVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  authBottomForm: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    marginTop: -16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flex: 1,
  },
  authFormHandle: {
    width: 36,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  authFormHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  authFormSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.4)',
    marginBottom: 24,
  },
  authInputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.4)',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  authMobileInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 14,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    height: 52,
    overflow: 'hidden',
    marginBottom: 16,
  },
  authMobilePrefix: {
    width: 56,
    height: '100%',
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
  },
  authMobilePrefixText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  authMobileInput: {
    flex: 1,
    height: '100%',
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 16,
  },
  authCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 24,
    gap: 12,
  },
  authCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  authCheckboxChecked: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  authCheckboxText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.38)',
    lineHeight: 16,
    flex: 1,
  },
  authFormFooterText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.28)',
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 15,
  },
  authFooterLink: {
    color: '#fff',
    textDecorationLine: 'underline',
  },
  authSimpleContainer: {
    flex: 1,
    backgroundColor: '#0A0810',
    paddingTop: 48,
    paddingHorizontal: 24,
  },
  authBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 32,
    alignSelf: 'flex-start',
  },
  authBackButtonText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
  },
  otpInputWrapper: {
    alignItems: 'center',
    marginVertical: 32,
  },
  otpInputBox: {
    width: 200,
    height: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 8,
  },
  otpResendText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.3)',
    textAlign: 'center',
    marginBottom: 24,
  },
  otpResendLink: {
    color: '#A78BFA',
    fontWeight: '600',
  },
  authPanInput: {
    height: 52,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  panHelperText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.25)',
    marginBottom: 32,
  },
  verifyScreenContainer: {
    flex: 1,
    backgroundColor: '#050507',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  verifyShieldBadgeContainer: {
    alignSelf: 'center',
    marginBottom: 40,
    shadowColor: '#EC4899',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  verifyShieldBadgeGradientBorder: {
    width: 108,
    height: 108,
    borderRadius: 54,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyShieldBadgeInner: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: '#0C0A15',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  verifyShieldCheckOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: 40,
  },
  verifyScreenHeading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#F1F5F9',
    textAlign: 'center',
    marginBottom: 36,
    letterSpacing: -0.5,
    fontFamily: Platform.OS === 'ios' ? 'Poppins-Bold' : 'sans-serif-medium',
  },
  verifyStepsBox: {
    backgroundColor: 'rgba(18, 16, 30, 0.7)',
    borderColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    gap: 20,
    marginBottom: 36,
    maxWidth: 320,
    alignSelf: 'center',
    width: '100%',
  },
  verifyStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  verifyStepIconCircleActive: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyStepIconCircleInactive: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyStepIconSquareActive: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyStepIconSquareInactive: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyStepIconGradientWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  verifyStepTitle: {
    color: '#F1F5F9',
    fontSize: 14,
    fontWeight: '700',
  },
  verifyStepDesc: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 11,
    marginTop: 2,
  },
  centeredView: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  homeScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 90,
  },
  homeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  homeGreetingText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  homeUserNameText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  homeHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  homeHeaderCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  homeHeaderBadgeDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7C3AED',
  },
  homeHeaderProfileBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    borderColor: 'rgba(124, 58, 237, 0.4)',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeHeaderProfileInitials: {
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: '700',
  },
  homeHeaderPillsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  homeHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 30,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
  },
  homeHeaderPillLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  homeHeaderPillValue: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '700',
  },
  homeTotalDueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(18, 16, 30, 0.7)',
    borderColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    marginBottom: 28,
  },
  homeTotalDueLeft: {
    flex: 1,
  },
  daysLeftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 5,
    marginBottom: 16,
  },
  daysLeftDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  daysLeftText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#EF4444',
    letterSpacing: 0.5,
  },
  totalDueLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 1,
    marginBottom: 4,
  },
  totalDueValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  homeDueCardButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  payNowBtnContainer: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  payNowBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  scheduleBtnContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scheduleBtnText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '600',
  },
  homeOverlappingCardsContainer: {
    width: 100,
    height: 90,
    position: 'relative',
  },
  homeMiniCard: {
    width: 76,
    height: 50,
    borderRadius: 8,
    position: 'absolute',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
  },
  homeMiniCardUnder: {
    top: 10,
    left: 20,
    transform: [{ rotate: '12deg' }],
    opacity: 0.5,
    zIndex: 1,
  },
  homeMiniCardTop: {
    top: 25,
    left: 4,
    transform: [{ rotate: '-8deg' }],
    zIndex: 2,
    padding: 6,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  miniCardMastercard: {
    flexDirection: 'row',
    alignSelf: 'flex-end',
  },
  mastercardCircle: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  miniCardLast4: {
    color: '#fff',
    fontSize: 7.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  exploreSectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  exploreList: {
    gap: 10,
  },
  exploreItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(18, 16, 30, 0.45)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  exploreItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exploreIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreItemTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  exploreItemDesc: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11.5,
    marginTop: 1,
  },
  homeAddCardBtn: {
    height: 52,
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    marginBottom: 40,
  },
  homeAddCardBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  authContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  authHeaderWrapper: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 12,
  },
  logoGradientPill: {
    flex: 1,
  },
  authTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -1,
  },
  authTitleSmall: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
  },
  authSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 1.5,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  authCard: {
    padding: 24,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 14,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    height: 48,
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  inputHelper: {
    fontSize: 11,
    color: '#4B5563',
    marginBottom: 20,
  },
  primaryButton: {
    height: 48,
    borderRadius: 14,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 20,
    gap: 4,
  },
  backButtonText: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '600',
  },
  verifyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginTop: 20,
    textAlign: 'center',
  },
  verifyDesc: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  greetingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  greetingText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  userNameText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  kycBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  kycText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
    textTransform: 'uppercase',
  },
  balanceGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  balanceCard: {
    flex: 1,
    padding: 16,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
  },
  balanceAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  balancePoints: {
    fontSize: 22,
    fontWeight: '800',
    color: '#EAB308',
    letterSpacing: -0.5,
  },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardActionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#A78BFA',
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  emptyCardContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyCardText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '600',
  },
  billDueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 10,
  },
  billCardLeft: {
    flex: 1,
  },
  bankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  bankNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  cardEndingText: {
    fontSize: 11,
    color: '#6B7280',
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
  },
  dueSubBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  billDueAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  dueDaysPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  daysRed: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  daysYellow: {
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
  },
  dueDaysText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#fff',
  },
  payNowBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  payNowText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#A78BFA',
  },
  actionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  actionItem: {
    alignItems: 'center',
    width: '22%',
  },
  actionIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9CA3AF',
    textAlign: 'center',
  },
  payScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  layoutToggleBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aggregateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 20,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    backgroundColor: 'rgba(139, 92, 246, 0.03)',
  },
  aggregateLeft: {
    flex: 1,
  },
  aggregateLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#A78BFA',
    textTransform: 'uppercase',
  },
  aggregateValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    marginTop: 2,
  },
  payAggregateBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  cardCarousel: {
    paddingLeft: 4,
    gap: 16,
    paddingBottom: 10,
  },
  creditCardContainer: {
    width: width * 0.7,
    height: 150,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 5,
  },
  creditCardSelected: {
    borderColor: '#8B5CF6',
    borderWidth: 2,
  },
  creditCardInner: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBankName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },
  cardDueTitle: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase',
  },
  cardDueVal: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  cardDueValSmall: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  cardRowFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardNumberText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    letterSpacing: 1,
  },
  cardExpiryText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.4)',
  },
  addCardCarouselTile: {
    width: width * 0.45,
    height: 150,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.01)',
  },
  addCardTileText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  cardListVertical: {
    gap: 12,
  },
  creditCardVertical: {
    width: '100%',
    height: 110,
    borderRadius: 18,
    overflow: 'hidden',
  },
  addCardVerticalTile: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.01)',
  },
  formCard: {
    padding: 20,
  },
  formRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  savedCardRow: {
    width: '100%',
    height: 100,
    borderRadius: 16,
    overflow: 'hidden',
  },
  mallHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cartIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadgeCount: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    fontSize: 9,
    color: '#fff',
    fontWeight: '900',
  },
  categoriesSlider: {
    gap: 8,
    paddingBottom: 4,
    marginBottom: 16,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
  },
  categoryPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  categoryPillTextActive: {
    color: '#fff',
  },
  gridHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  productCard: {
    width: '48%',
    borderRadius: 16,
    backgroundColor: '#161620',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#1e1e1e',
  },
  productCardBody: {
    padding: 12,
  },
  productBrand: {
    fontSize: 9,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
    marginVertical: 2,
  },
  productCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  productPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#A78BFA',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  productDetailImg: {
    width: '100%',
    height: 240,
    borderRadius: 20,
    marginBottom: 16,
    backgroundColor: '#1f1f1f',
  },
  productDetailCard: {
    padding: 20,
  },
  productDetailBrand: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productDetailName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginTop: 4,
  },
  detailRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(234, 179, 8, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 2,
  },
  ratingPillText: {
    fontSize: 11,
    color: '#EAB308',
    fontWeight: '800',
  },
  reviewsCountText: {
    fontSize: 11,
    color: '#4B5563',
  },
  productPriceDetail: {
    fontSize: 22,
    fontWeight: '900',
    color: '#A78BFA',
    marginVertical: 12,
  },
  productDescription: {
    fontSize: 13,
    color: '#9CA3AF',
    lineHeight: 18,
    marginBottom: 20,
  },
  cartItemsList: {
    gap: 10,
    marginBottom: 20,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  cartItemImg: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#1f1f1f',
  },
  qtyControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  qtyBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  qtyText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
  },
  checkoutOptionsCard: {
    padding: 16,
    marginBottom: 16,
  },
  optionsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
  },
  pincodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 12,
  },
  pincodeInput: {
    flex: 1,
    color: '#fff',
    fontSize: 13,
    marginLeft: 6,
  },
  deliveryModeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  deliveryModeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryModeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  deliveryModeSubtitle: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 1,
  },
  deliveryModeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deliveryModePrice: {
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 12,
  },
  summaryBillCard: {
    padding: 16,
    gap: 8,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTextLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  summaryTextVal: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '700',
  },
  summaryPointsVal: {
    fontSize: 12,
    color: '#A78BFA',
    fontWeight: '700',
  },
  summaryGrandLabel: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '800',
  },
  summaryGrandVal: {
    fontSize: 16,
    color: '#A78BFA',
    fontWeight: '900',
  },
  pointsBarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    marginBottom: 12,
    borderColor: 'rgba(234,179,8,0.2)',
    backgroundColor: 'rgba(234,179,8,0.02)',
  },
  pointsBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pointsBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EAB308',
  },
  pointsBarVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#EAB308',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 13,
  },
  rewardImagePlaceholder: {
    height: 110,
    backgroundColor: '#1e1e1e',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pointsText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#EAB308',
    marginTop: 4,
  },
  rewardProductDetailImg: {
    height: 180,
    backgroundColor: '#161620',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
  },
  rewardPointsDetail: {
    fontSize: 22,
    fontWeight: '900',
    color: '#EAB308',
    marginVertical: 12,
  },
  rewardCalcs: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 12,
    padding: 12,
    gap: 6,
    marginBottom: 20,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calcLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  calcValue: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '700',
  },
  cartItemIconPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.02)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationList: {
    gap: 10,
    marginTop: 12,
  },
  notificationCard: {
    padding: 14,
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  notifTime: {
    fontSize: 10,
    color: '#4B5563',
  },
  notifDesc: {
    fontSize: 11,
    color: '#9CA3AF',
    lineHeight: 15,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  orderIdText: {
    fontSize: 10,
    color: '#4B5563',
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
  },
  orderStatusPill: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  orderStatusText: {
    fontSize: 8,
    color: '#A78BFA',
    fontWeight: '800',
  },
  profileHeaderCard: {
    paddingVertical: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImgBig: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderColor: '#7C3AED',
    borderWidth: 2.5,
    marginBottom: 12,
  },
  profileNameText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  profileEmailText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  profileMenuContainer: {
    gap: 10,
  },
  profileMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuLabel: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
  },
  successIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  rewardsClaimCard: {
    width: '100%',
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  rewardCardHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  earnedRewardsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  earnedRewardItem: {
    alignItems: 'center',
  },
  earnedRewardVal: {
    fontSize: 22,
    fontWeight: '900',
    color: '#10B981',
  },
  earnedRewardLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '600',
  },
  verticalDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  orderDetailsPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 16,
  },
  orderIdTextCenter: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '700',
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContentSheet: {
    backgroundColor: '#0F0F16',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  currencySymbol: {
    fontSize: 18,
    color: '#A78BFA',
    fontWeight: '800',
    marginRight: 6,
  },
  payOptionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  payAmtBtn: {
    flex: 1,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  payAmtBtnActive: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.06)',
  },
  payAmtBtnLabel: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  payAmtBtnVal: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '800',
    marginTop: 4,
  },
  upiAppRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    backgroundColor: 'rgba(255,255,255,0.01)',
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  upiAppRowActive: {
    borderColor: 'rgba(139, 92, 246, 0.3)',
    backgroundColor: 'rgba(139, 92, 246, 0.03)',
  },
  upiAppName: {
    flex: 1,
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },
  radioBtn: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioBtnActive: {
    borderColor: '#8B5CF6',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8B5CF6',
  },
});
