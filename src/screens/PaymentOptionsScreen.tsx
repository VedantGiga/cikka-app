import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Animated,
  Easing,
  Platform,
  Dimensions,
  Modal,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Path,
  Rect,
  Line,
  Polyline,
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface PaymentOptionsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const POPULAR_UPI_METHODS = [
  { id: 'gpay', name: 'Google Pay', type: 'gpay' },
  { id: 'phonepe', name: 'PhonePe', type: 'phonepe' },
  { id: 'paytm', name: 'Paytm UPI', type: 'paytm' },
  { id: 'bhim', name: 'BHIM UPI', type: 'bhim' },
];

const OTHER_BANKS = [
  'Axis Bank Netbanking',
  'Kotak Mahindra Bank Netbanking',
  'Punjab National Bank Netbanking',
  'Bank of Baroda Netbanking',
  'IDFC FIRST Bank Netbanking',
  'Canara Bank Netbanking',
  'IndusInd Bank Netbanking',
  'Union Bank of India Netbanking',
];

export default function PaymentOptionsScreen({
  onNavigate,
  onBack,
  data,
}: PaymentOptionsScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 24) + 8;
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16) + 8;

  // Extract initial amount and card details
  const rawBalance = data?.amount || '₹28,450.00';
  const cleanBalance = rawBalance.replace('₹', '').trim();
  const numBalance = parseFloat(cleanBalance.replace(/,/g, '')) || 28450;

  const bankName = data?.cardName || data?.bank || 'HDFC Bank';
  const dueText = data?.dueText || 'Due in 4 days • 19 Sep 2026';

  const [selectedChip, setSelectedChip] = useState<'total' | 'min' | 'custom'>('total');
  const [amountInput, setAmountInput] = useState(cleanBalance || '28,450.00');
  const [selectedMethod, setSelectedMethod] = useState<string>('gpay');
  const [selectedBank, setSelectedBank] = useState<string>('');

  const [isDebitCardExpanded, setIsDebitCardExpanded] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [bankPickerVisible, setBankPickerVisible] = useState(false);
  const textInputRef = useRef<TextInput>(null);

  // ── CINEMATIC FULL-SCREEN PAYMENT OVERLAY STATE ──
  const [isOverlayVisible, setIsOverlayVisible] = useState(false);
  const [overlayStage, setOverlayStage] = useState<'processing' | 'telemetry' | 'rewards'>('processing');
  const [procTitle, setProcTitle] = useState('Redirecting to Google Pay...');
  const [procSubtext, setProcSubtext] = useState(`Opening secure gateway for ₹${amountInput}`);

  const [partnerTxnId, setPartnerTxnId] = useState('');
  const [timestamp, setTimestamp] = useState('');

  // Animated values for overlay
  const overlayFade = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  // Full-Screen Multi-Colour Aurora Drift & Sweep Animations
  const auroraDriftAnim = useRef(new Animated.Value(0)).current;
  const auroraSweepUp = useRef(new Animated.Value(0)).current;

  // Telemetry animations
  const telemetryFade = useRef(new Animated.Value(0)).current;
  const telemetryY = useRef(new Animated.Value(24)).current;

  // Reward cards spring entrance physics
  const rewardsFade = useRef(new Animated.Value(0)).current;
  const rewardCard1Y = useRef(new Animated.Value(120)).current;
  const rewardCard1Scale = useRef(new Animated.Value(0.7)).current;
  const rewardCard1Rotate = useRef(new Animated.Value(0)).current;

  const rewardCard2Y = useRef(new Animated.Value(150)).current;
  const rewardCard2Scale = useRef(new Animated.Value(0.65)).current;
  const rewardCard2Rotate = useRef(new Animated.Value(0)).current;

  // Count-up display numbers
  const [displayCashback, setDisplayCashback] = useState(0);
  const [displayCiPoints, setDisplayCiPoints] = useState(0);

  // Entrance slide-in for Checkout Page
  const pageSlideAnim = useRef(new Animated.Value(300)).current;
  const pageFadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(pageSlideAnim, {
        toValue: 0,
        duration: 340,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      Animated.timing(pageFadeAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const startAuroraDrift = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(auroraDriftAnim, {
          toValue: 1,
          duration: 3400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(auroraDriftAnim, {
          toValue: 0,
          duration: 3400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Spinner
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Pulse core
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  };

  const handleChipSelect = (type: 'total' | 'min' | 'custom') => {
    setSelectedChip(type);
    if (type === 'total') {
      const formatted = numBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      setAmountInput(formatted);
    } else if (type === 'min') {
      const minDue = Math.round(numBalance * 0.1);
      const formatted = minDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      setAmountInput(formatted);
    } else if (type === 'custom') {
      textInputRef.current?.focus();
    }
  };

  // ── TRIGGER FULL CINEMATIC PROCESS FLOW ON PROCEED TO PAY CLICK ──
  const handleProceed = () => {
    let methodName = 'Google Pay';
    const upiMatch = POPULAR_UPI_METHODS.find((m) => m.id === selectedMethod);
    if (upiMatch) {
      methodName = upiMatch.name;
    } else if (selectedBank) {
      methodName = selectedBank;
    } else if (isDebitCardExpanded) {
      methodName = 'Debit / Credit Card';
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    setTimestamp(`${dateStr}, ${timeStr}`);
    setPartnerTxnId('TXN' + Math.floor(100000000000 + Math.random() * 900000000000));

    setProcTitle(`Redirecting to ${methodName}...`);
    setProcSubtext(`Opening secure gateway for ₹${amountInput}`);
    setOverlayStage('processing');
    setIsOverlayVisible(true);

    // Reset animations
    overlayFade.setValue(1);
    auroraSweepUp.setValue(0);
    telemetryFade.setValue(0);
    telemetryY.setValue(24);
    rewardsFade.setValue(0);

    startAuroraDrift();

    // ── SCREEN 1 (STEP A): 700ms - Verifying transaction status
    setTimeout(() => {
      setProcTitle('Verifying transaction status...');
      setProcSubtext('Validating NPCI settlement & bank authorization...');
    }, 700);

    // ── SCREEN 1 (STEP B): 1400ms - AURORA SWEEPS UP!
    setTimeout(() => {
      Animated.timing(auroraSweepUp, {
        toValue: 1,
        duration: 800,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }).start();
    }, 1400);

    // ── SCREEN 2 (STEP C): 2200ms - SHOW TELEMETRY SCREEN
    setTimeout(() => {
      setOverlayStage('telemetry');
      Animated.parallel([
        Animated.timing(telemetryFade, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(telemetryY, {
          toValue: 0,
          duration: 400,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
      ]).start();
    }, 2200);
  };

  // ── SCREEN 3: REVEAL EXECUTIVE DUAL REWARD CARDS ──
  const handleRevealRewards = () => {
    setOverlayStage('rewards');

    rewardCard1Y.setValue(120);
    rewardCard1Scale.setValue(0.7);
    rewardCard1Rotate.setValue(-8);

    rewardCard2Y.setValue(150);
    rewardCard2Scale.setValue(0.65);
    rewardCard2Rotate.setValue(10);

    Animated.parallel([
      Animated.timing(rewardsFade, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.spring(rewardCard1Y, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
        Animated.spring(rewardCard1Scale, { toValue: 1, friction: 5, tension: 130, useNativeDriver: true }),
        Animated.spring(rewardCard1Rotate, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.delay(120),
        Animated.parallel([
          Animated.spring(rewardCard2Y, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
          Animated.spring(rewardCard2Scale, { toValue: 1, friction: 5, tension: 130, useNativeDriver: true }),
          Animated.spring(rewardCard2Rotate, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
        ]),
      ]),
    ]).start();

    // Silky slow count-up animation for cashback & CI points
    const currentNum = parseFloat(amountInput.replace(/,/g, '')) || 28450;
    const targetCashback = Math.round(currentNum);
    const targetCiPoints = Math.round(currentNum * 10);
    const countDuration = 1800; // ms
    const startTime = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / countDuration);
      const easeProgress = 1 - Math.pow(1 - progress, 3);

      setDisplayCashback(Math.floor(easeProgress * targetCashback));
      setDisplayCiPoints(Math.floor(easeProgress * targetCiPoints));

      if (progress >= 1) {
        clearInterval(timer);
        setDisplayCashback(targetCashback);
        setDisplayCiPoints(targetCiPoints);
      }
    }, 16);
  };

  const handleFinishRewards = () => {
    setIsOverlayVisible(false);
    if (onNavigate) {
      onNavigate('rewards');
    } else {
      onBack?.();
    }
  };

  const formattedTotalChip = `Total: ₹${Math.round(numBalance).toLocaleString('en-IN')}`;
  const formattedMinChip = `Min: ₹${Math.round(numBalance * 0.1).toLocaleString('en-IN')}`;

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.3],
  });

  // Smooth SVG aurora wave translations
  const auroraTranslateY1 = auroraDriftAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -35] });
  const auroraScale1 = auroraDriftAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });

  const sweepTranslateY = auroraSweepUp.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -SCREEN_HEIGHT * 1.1],
  });
  const sweepScale = auroraSweepUp.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.5],
  });
  const sweepOpacity = auroraSweepUp.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [1, 0.85, 0],
  });

  const card1RotString = rewardCard1Rotate.interpolate({
    inputRange: [-10, 0, 10],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const card2RotString = rewardCard2Rotate.interpolate({
    inputRange: [-10, 0, 10],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: pageFadeAnim,
          transform: [{ translateX: pageSlideAnim }],
        },
      ]}
    >
      {/* ── 1. CLEAN TOP BAR WITH CLOSE BUTTON (Pure White) ── */}
      <View style={[styles.headerBar, { paddingTop: topPadding }]}>
        <Text style={styles.headerTitle}>Checkout &amp; Pay Dues</Text>
        <TouchableOpacity
          style={styles.closeBtn}
          activeOpacity={0.7}
          onPress={onBack}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="18" y1="6" x2="6" y2="18" />
            <Line x1="6" y1="6" x2="18" y2="18" />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* ── 2. SCROLLABLE CONTENT BODY ── */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── DARK STATEMENT SUMMARY & EDITABLE AMOUNT CARD ── */}
        <View style={styles.darkSummaryCard}>
          <LinearGradient
            colors={['#14121b', '#09090b', '#040406']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.08)', 'transparent']}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Bank Info Header Row */}
          <View style={styles.summaryHeaderRow}>
            <View style={styles.bankTextWrap}>
              <Text style={styles.bankTitleText}>{bankName}</Text>
              <Text style={styles.dueSubText}>{dueText}</Text>
            </View>
            <View style={styles.nsdlBadge}>
              <Text style={styles.nsdlBadgeText}>NSDL Verified</Text>
            </View>
          </View>

          <View style={styles.cardDivider} />

          {/* Editable Payable Amount Input */}
          <View style={styles.amountInputSection}>
            <Text style={styles.amountLabel}>ENTER PAYMENT AMOUNT</Text>
            <View style={styles.amountInputRow}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                ref={textInputRef}
                style={styles.amountTextInput}
                value={amountInput}
                onChangeText={(val) => {
                  setAmountInput(val);
                  setSelectedChip('custom');
                }}
                keyboardType="numeric"
                placeholderTextColor="rgba(255,255,255,0.4)"
                selectTextOnFocus
              />
            </View>

            {/* Quick Amount Selection Chips (3-column grid) */}
            <View style={styles.chipsRow}>
              {/* 1. Total Due Chip */}
              <TouchableOpacity
                style={[
                  styles.amountChip,
                  selectedChip === 'total' && styles.amountChipActive,
                ]}
                activeOpacity={0.8}
                onPress={() => handleChipSelect('total')}
              >
                <Text
                  style={[
                    styles.amountChipText,
                    selectedChip === 'total' && styles.amountChipTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {formattedTotalChip}
                </Text>
              </TouchableOpacity>

              {/* 2. Min Due Chip */}
              <TouchableOpacity
                style={[
                  styles.amountChip,
                  selectedChip === 'min' && styles.amountChipActive,
                ]}
                activeOpacity={0.8}
                onPress={() => handleChipSelect('min')}
              >
                <Text
                  style={[
                    styles.amountChipText,
                    selectedChip === 'min' && styles.amountChipTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {formattedMinChip}
                </Text>
              </TouchableOpacity>

              {/* 3. Custom Chip */}
              <TouchableOpacity
                style={[
                  styles.amountChip,
                  selectedChip === 'custom' && styles.amountChipActive,
                ]}
                activeOpacity={0.8}
                onPress={() => handleChipSelect('custom')}
              >
                <Text
                  style={[
                    styles.amountChipText,
                    selectedChip === 'custom' && styles.amountChipTextActive,
                  ]}
                >
                  Custom
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── SECTION 1: POPULAR UPI ── */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionHeader}>POPULAR UPI</Text>
          <View style={styles.upiGrid}>
            {POPULAR_UPI_METHODS.map((methodItem) => {
              const isSelected = selectedMethod === methodItem.id;
              return (
                <TouchableOpacity
                  key={methodItem.id}
                  style={[
                    styles.upiCard,
                    isSelected && styles.upiCardSelected,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => {
                    setSelectedMethod(methodItem.id);
                    setSelectedBank('');
                    setIsDebitCardExpanded(false);
                  }}
                >
                  <View style={styles.upiIconSquircle}>
                    {methodItem.type === 'gpay' && (
                      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                        <Path d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z" fill="#EA4335" />
                        <Path d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" fill="#4285F4" />
                        <Path d="M5.6 13.8c-.2-.7-.4-1.4-.4-2.2s.2-1.5.4-2.2L1.9 6.5C.7 8.9 0 11.6 0 14.5s.7 5.6 1.9 8l3.7-8.7z" fill="#FBBC05" />
                        <Path d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z" fill="#34A853" />
                      </Svg>
                    )}
                    {methodItem.type === 'phonepe' && (
                      <Text style={styles.phonePeLogoText}>पे</Text>
                    )}
                    {methodItem.type === 'paytm' && (
                      <Text style={styles.paytmLogoText}>Paytm</Text>
                    )}
                    {methodItem.type === 'bhim' && (
                      <Text style={styles.bhimLogoText}>BHIM</Text>
                    )}
                  </View>
                  <Text style={styles.upiLabelText}>{methodItem.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── SECTION 2: NETBANKING ── */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionHeader}>NETBANKING</Text>
          <View style={styles.netbankingCardBox}>
            {/* Quick 3 Banks Row */}
            <View style={styles.quickBanksRow}>
              {['HDFC Bank', 'ICICI Bank', 'State Bank'].map((bName) => {
                const isSelected = selectedBank === bName;
                return (
                  <TouchableOpacity
                    key={bName}
                    style={[
                      styles.quickBankBtn,
                      isSelected && styles.quickBankBtnSelected,
                    ]}
                    activeOpacity={0.75}
                    onPress={() => {
                      setSelectedBank(bName);
                      setSelectedMethod('');
                      setIsDebitCardExpanded(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.quickBankBtnText,
                        isSelected && styles.quickBankBtnTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {bName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Other Bank Portal Dropdown Button */}
            <TouchableOpacity
              style={styles.bankDropdownBtn}
              activeOpacity={0.8}
              onPress={() => setBankPickerVisible(true)}
            >
              <Text
                style={[
                  styles.bankDropdownText,
                  selectedBank && !['HDFC Bank', 'ICICI Bank', 'State Bank'].includes(selectedBank) && styles.bankDropdownTextActive,
                ]}
                numberOfLines={1}
              >
                {selectedBank && !['HDFC Bank', 'ICICI Bank', 'State Bank'].includes(selectedBank)
                  ? selectedBank
                  : 'Select Other Bank Portal...'}
              </Text>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="6 9 12 15 18 9" />
              </Svg>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── SECTION 3: DEBIT CARD ── */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionHeader}>DEBIT CARD</Text>
          <View style={styles.debitCardContainer}>
            <TouchableOpacity
              style={styles.debitCardHeaderRow}
              activeOpacity={0.8}
              onPress={() => {
                setIsDebitCardExpanded(!isDebitCardExpanded);
                if (!isDebitCardExpanded) {
                  setSelectedMethod('');
                  setSelectedBank('');
                }
              }}
            >
              <View style={styles.debitCardLeft}>
                <View style={styles.debitIconSquircle}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="2" y="5" width="20" height="14" rx="2" />
                    <Line x1="2" y1="10" x2="22" y2="10" />
                  </Svg>
                </View>
                <Text style={styles.debitTitleText}>Debit / Credit Card</Text>
              </View>

              <Svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  transform: [{ rotate: isDebitCardExpanded ? '180deg' : '0deg' }],
                }}
              >
                <Polyline points="6 9 12 15 18 9" />
              </Svg>
            </TouchableOpacity>

            {/* Collapsible Form */}
            {isDebitCardExpanded && (
              <View style={styles.debitFormWrap}>
                <TextInput
                  style={styles.cardInput}
                  placeholder="Card Number (16 digits)"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  maxLength={19}
                  value={cardNumber}
                  onChangeText={setCardNumber}
                />
                <View style={styles.cardInputRow}>
                  <TextInput
                    style={[styles.cardInput, { flex: 1 }]}
                    placeholder="MM / YY"
                    placeholderTextColor="#94a3b8"
                    maxLength={5}
                    value={cardExpiry}
                    onChangeText={setCardExpiry}
                  />
                  <TextInput
                    style={[styles.cardInput, { flex: 1 }]}
                    placeholder="CVV"
                    placeholderTextColor="#94a3b8"
                    secureTextEntry
                    maxLength={4}
                    value={cardCvv}
                    onChangeText={setCardCvv}
                  />
                </View>
              </View>
            )}
          </View>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* ── 3. STICKY BOTTOM CTA BAR ── */}
      <View style={[styles.bottomStickyBar, { paddingBottom: bottomPadding }]}>
        <TouchableOpacity
          style={styles.proceedBtn}
          activeOpacity={0.88}
          onPress={handleProceed}
        >
          <Text style={styles.proceedBtnText}>
            Proceed to Pay ₹{amountInput || '0.00'}
          </Text>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="9 18 15 12 9 6" />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* ── BANK SELECTION MODAL ── */}
      <Modal
        visible={bankPickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setBankPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setBankPickerVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalHeaderTitle}>Select Bank</Text>
            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {OTHER_BANKS.map((b, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.bankOptionRow}
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedBank(b);
                    setSelectedMethod('');
                    setIsDebitCardExpanded(false);
                    setBankPickerVisible(false);
                  }}
                >
                  <Text style={styles.bankOptionText}>{b}</Text>
                  {selectedBank === b && (
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="20 6 9 17 4 12" />
                    </Svg>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* ── CINEMATIC FULL-SCREEN MODAL OVERLAY (PERFECT GPU SVG RADIAL GRADIENTS) ── */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      <Modal
        visible={isOverlayVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
      >
        <StatusBar barStyle={overlayStage === 'rewards' ? 'dark-content' : 'light-content'} />
        <View
          style={[
            styles.fullScreenOverlay,
            overlayStage === 'rewards' ? styles.overlayWhite : styles.overlayDark,
          ]}
        >
          {/* 1. Screen 1: Pure Mathematical SVG Radial Gradient Matching HTML 1-to-1 */}
          {overlayStage === 'processing' && (
            <View style={StyleSheet.absoluteFill}>
              <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient
                    id="htmlRadialBg"
                    cx="50%"
                    cy="40%"
                    rx="80%"
                    ry="70%"
                    fx="50%"
                    fy="40%"
                  >
                    <Stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.36" />
                    <Stop offset="45%" stopColor="#db2777" stopOpacity="0.18" />
                    <Stop offset="85%" stopColor="#050508" stopOpacity="1" />
                    <Stop offset="100%" stopColor="#050508" stopOpacity="1" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#htmlRadialBg)" />
              </Svg>
            </View>
          )}

          {/* 2. Screen 2: Pure Mathematical SVG Radial Luminance Gradient */}
          {overlayStage === 'telemetry' && (
            <View style={StyleSheet.absoluteFill}>
              <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient
                    id="htmlTelemetryBg"
                    cx="50%"
                    cy="30%"
                    rx="75%"
                    ry="65%"
                    fx="50%"
                    fy="30%"
                  >
                    <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
                    <Stop offset="50%" stopColor="#18181b" stopOpacity="0.95" />
                    <Stop offset="90%" stopColor="#09090b" stopOpacity="1" />
                    <Stop offset="100%" stopColor="#050508" stopOpacity="1" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#htmlTelemetryBg)" />
              </Svg>
            </View>
          )}

          {/* ── FULL-BLEED MULTI-COLOUR AURORA SVG GLOW SYSTEM (ACTIVE DRIFT & SWEEP UP) ── */}
          {overlayStage !== 'rewards' && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.auroraSweepContainer,
                {
                  transform: [
                    { translateY: sweepTranslateY },
                    { scale: sweepScale },
                  ],
                  opacity: sweepOpacity,
                },
              ]}
            >
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    transform: [
                      { translateY: auroraTranslateY1 },
                      { scale: auroraScale1 },
                    ],
                  },
                ]}
              >
                <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
                  <Defs>
                    <RadialGradient id="auroraGlowSvg" cx="50%" cy="100%" rx="65%" ry="70%">
                      <Stop offset="0%" stopColor="#ec4899" stopOpacity="0.55" />
                      <Stop offset="30%" stopColor="#8b5cf6" stopOpacity="0.5" />
                      <Stop offset="60%" stopColor="#f59e0b" stopOpacity="0.38" />
                      <Stop offset="80%" stopColor="#06b6d4" stopOpacity="0.25" />
                      <Stop offset="100%" stopColor="#050508" stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100%" height="100%" fill="url(#auroraGlowSvg)" />
                </Svg>
              </Animated.View>
            </Animated.View>
          )}

          {/* ── OVERLAY STAGE 1: DYNAMIC REDIRECTION & PROCESSING ── */}
          {overlayStage === 'processing' && (
            <View style={styles.overlayCenterWrap}>
              {/* Spinner & Core Pulse Dot */}
              <View style={styles.spinnerContainer}>
                <Animated.View
                  style={[
                    styles.spinnerOuterRing,
                    { transform: [{ rotate: spinInterpolate }] },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.spinnerInnerDot,
                    { transform: [{ scale: pulseScale }] },
                  ]}
                />
              </View>

              {/* Dynamic Status Text */}
              <View style={styles.procTextWrap}>
                <Text style={styles.procTitleText}>{procTitle}</Text>
                <Text style={styles.procSubText}>{procSubtext}</Text>
              </View>
            </View>
          )}

          {/* ── OVERLAY STAGE 2: TELEMETRY COMPLETED STATE ── */}
          {overlayStage === 'telemetry' && (
            <Animated.View
              style={[
                styles.telemetryOverlayWrap,
                {
                  paddingTop: topPadding + 20,
                  paddingBottom: bottomPadding + 10,
                  opacity: telemetryFade,
                  transform: [{ translateY: telemetryY }],
                },
              ]}
            >
              <View style={styles.telemetryContentBox}>
                {/* Header */}
                <View style={styles.telemetryHeader}>
                  <Text style={styles.telemetryStatusTag}>TRANSACTION COMPLETE</Text>
                  <Text style={styles.telemetryMainAmount}>₹{amountInput}</Text>
                  <Text style={styles.telemetryMethodText}>
                    Settled via {selectedBank || (POPULAR_UPI_METHODS.find((m) => m.id === selectedMethod)?.name || 'Google Pay')} UPI
                  </Text>
                </View>

                {/* Frameless Telemetry Details */}
                <View style={styles.telemetryTableBox}>
                  <View style={styles.telemetryRow}>
                    <Text style={styles.telemetryLabel}>Payment ID (Cikka)</Text>
                    <Text style={styles.telemetryValueMono}>CKA029CP1000123</Text>
                  </View>

                  <View style={styles.telemetryRow}>
                    <Text style={styles.telemetryLabel}>Transaction ID (Partner)</Text>
                    <Text style={styles.telemetryValueMono}>{partnerTxnId}</Text>
                  </View>

                  <View style={styles.telemetryDivider} />

                  <View style={styles.telemetryRow}>
                    <Text style={styles.telemetryLabel}>Date &amp; Time</Text>
                    <Text style={styles.telemetryValueText}>{timestamp}</Text>
                  </View>
                </View>

                {/* Get Rewards Button */}
                <TouchableOpacity
                  style={styles.getRewardsBtn}
                  activeOpacity={0.88}
                  onPress={handleRevealRewards}
                >
                  <Text style={styles.getRewardsBtnText}>Get Rewards</Text>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="9 18 15 12 9 6" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}

          {/* ── OVERLAY STAGE 3: SIGNATURE WHITE REWARDS CANVAS WITH DUAL LUXURY BLACK CARDS ── */}
          {overlayStage === 'rewards' && (
            <Animated.View
              style={[
                styles.rewardsOverlayWrap,
                {
                  paddingTop: topPadding + 20,
                  paddingBottom: bottomPadding + 10,
                  opacity: rewardsFade,
                },
              ]}
            >
              {/* Header on White Canvas */}
              <View style={styles.rewardsTopHeader}>
                <Text style={styles.rewardsHeaderTag}>
                  PAYMENT COMPLETE • REWARDS UNLOCKED
                </Text>
                <Text style={styles.rewardsMainTitle}>Exclusive Privilege Earned</Text>
              </View>

              {/* Cards Stack Container */}
              <View style={styles.rewardsCardsStack}>
                {/* ── CARD 1: EXECUTIVE BLACK CASHBACK CARD ── */}
                <Animated.View
                  style={[
                    styles.rewardBlackCardWrap,
                    {
                      transform: [
                        { translateY: rewardCard1Y },
                        { scale: rewardCard1Scale },
                        { rotate: card1RotString },
                      ],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#181524', '#0f0e17', '#09090b']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Top Edge Sheen */}
                  <LinearGradient
                    colors={['rgba(255, 255, 255, 0.12)', 'transparent']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.4 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Main Cashback Amount */}
                  <View style={styles.cardCenterContent}>
                    <Text style={styles.cashbackAmountText}>
                      ₹{displayCashback.toLocaleString('en-IN')}
                    </Text>

                    {/* Actual Gradient Metallic Silver Badge Pill: YOU WON */}
                    <LinearGradient
                      colors={['#e2e8f0', '#ffffff', '#cbd5e1']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.silverPillBadgeGradient}
                    >
                      <Text style={styles.silverPillText}>YOU WON</Text>
                    </LinearGradient>

                    <Text style={styles.cardSublineText}>Instant Cashback Credited</Text>
                  </View>
                </Animated.View>

                {/* ── CARD 2: EXECUTIVE BLACK CI POINTS CARD ── */}
                <Animated.View
                  style={[
                    styles.rewardBlackCardWrap,
                    {
                      transform: [
                        { translateY: rewardCard2Y },
                        { scale: rewardCard2Scale },
                        { rotate: card2RotString },
                      ],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#181524', '#0f0e17', '#09090b']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Top Edge Sheen */}
                  <LinearGradient
                    colors={['rgba(255, 255, 255, 0.12)', 'transparent']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.4 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Main CI Points Amount */}
                  <View style={styles.cardCenterContent}>
                    <View style={styles.ciPointsValueRow}>
                      <Text style={styles.ciPointsAmountText}>
                        {displayCiPoints.toLocaleString('en-IN')}
                      </Text>
                      <Text style={styles.ciPointsLabelSuffix}>CI Points</Text>
                    </View>

                    {/* Actual Gradient Metallic Gold Badge Pill: REWARDS UNLOCKED */}
                    <LinearGradient
                      colors={['#fde68a', '#fef3c7', '#fcd34d']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.goldPillBadgeGradient}
                    >
                      <Text style={styles.goldPillText}>REWARDS UNLOCKED</Text>
                    </LinearGradient>

                    <Text style={styles.cardSublineText}>
                      10X Bonus Points Added to Cikka Wallet
                    </Text>
                  </View>
                </Animated.View>
              </View>

              {/* Action Button: Explore Reward Store!! */}
              <View style={styles.rewardStoreBtnWrap}>
                <TouchableOpacity
                  style={styles.exploreStoreBtn}
                  activeOpacity={0.88}
                  onPress={handleFinishRewards}
                >
                  <Text style={styles.exploreStoreBtnText}>Explore Reward Store!!</Text>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="9 18 15 12 9 6" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  /* ── 1. Top Header ── */
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── 2. Scroll Area ── */
  scrollContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },

  /* ── Statement Summary Dark Card ── */
  darkSummaryCard: {
    width: '100%',
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 6,
    marginBottom: 20,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  bankTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  bankTitleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  dueSubText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#cbd5e1',
    marginTop: 2,
  },
  nsdlBadge: {
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  nsdlBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.95)',
  },
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 14,
  },
  amountInputSection: {
    width: '100%',
  },
  amountLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: 'rgba(203, 213, 225, 0.9)',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  currencySymbol: {
    fontSize: 27,
    fontWeight: '700',
    color: '#ffffff',
    marginRight: 6,
  },
  amountTextInput: {
    flex: 1,
    fontSize: 27,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
    paddingVertical: 2,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    width: '100%',
  },
  amountChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountChipActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  amountChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  amountChipTextActive: {
    color: '#09090b',
    fontWeight: '800',
  },

  /* ── Section Structure ── */
  sectionWrap: {
    width: '100%',
    marginBottom: 18,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 10,
    marginLeft: 2,
  },

  /* ── UPI Grid ── */
  upiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  upiCard: {
    width: (SCREEN_WIDTH - 32 - 10) / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    borderRadius: 18,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  upiCardSelected: {
    borderWidth: 2,
    borderColor: '#09090b',
    backgroundColor: '#f1f5f9',
  },
  upiIconSquircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  phonePeLogoText: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#5f259f',
  },
  paytmLogoText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#0284c7',
    letterSpacing: -0.4,
  },
  bhimLogoText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#ea580c',
    letterSpacing: -0.3,
  },
  upiLabelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
    flex: 1,
  },

  /* ── Netbanking Container ── */
  netbankingCardBox: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    padding: 12,
    gap: 9,
  },
  quickBanksRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  quickBankBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBankBtnSelected: {
    borderWidth: 2,
    borderColor: '#09090b',
  },
  quickBankBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  quickBankBtnTextSelected: {
    fontWeight: '800',
  },
  bankDropdownBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankDropdownText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  bankDropdownTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },

  /* ── Debit Card Container ── */
  debitCardContainer: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    padding: 14,
  },
  debitCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  debitCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  debitIconSquircle: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  debitTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  debitFormWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 9,
  },
  cardInput: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  cardInputRow: {
    flexDirection: 'row',
    gap: 8,
  },

  /* ── 3. Bottom Sticky Bar ── */
  bottomStickyBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingHorizontal: 16,
    paddingTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  proceedBtn: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  proceedBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
  },

  /* ── Bank Picker Modal ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    maxHeight: 400,
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 14,
  },
  bankOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  bankOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
  },

  /* ═══════════════════════════════════════════════════════════════════ */
  /* ── FULL SCREEN IMMERSIVE MODAL OVERLAY ── */
  /* ═══════════════════════════════════════════════════════════════════ */
  fullScreenOverlay: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  overlayDark: {
    backgroundColor: '#050508',
  },
  overlayWhite: {
    backgroundColor: '#ffffff',
  },

  /* ── Full-Bleed Multi-Colour Aurora Gradient Layer Container ── */
  auroraSweepContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 0.75,
    overflow: 'hidden',
  },

  /* ── Overlay Stage 1: Processing ── */
  overlayCenterWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 10,
  },
  spinnerContainer: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
    position: 'relative',
  },
  spinnerOuterRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderTopColor: '#ffffff',
  },
  spinnerInnerDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ffffff',
  },
  procTextWrap: {
    alignItems: 'center',
    width: '100%',
  },
  procTitleText: {
    fontSize: 21,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 8,
  },
  procSubText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#cbd5e1',
    textAlign: 'center',
  },

  /* ── Overlay Stage 2: Telemetry ── */
  telemetryOverlayWrap: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    zIndex: 10,
  },
  telemetryContentBox: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
  },
  telemetryHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  telemetryStatusTag: {
    fontSize: 11,
    fontWeight: '900',
    color: '#34d399',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  telemetryMainAmount: {
    fontSize: 38,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
    lineHeight: 46,
  },
  telemetryMethodText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#cbd5e1',
    marginTop: 4,
  },
  telemetryTableBox: {
    width: '100%',
    paddingHorizontal: 6,
    gap: 12,
    marginBottom: 36,
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryLabel: {
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  telemetryValueMono: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.8,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  telemetryValueText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  telemetryDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 4,
  },
  getRewardsBtn: {
    width: '100%',
    height: 52,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  getRewardsBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#09090b',
  },

  /* ── Overlay Stage 3: Rewards (White Canvas) ── */
  rewardsOverlayWrap: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  rewardsTopHeader: {
    alignItems: 'center',
    width: '100%',
    paddingTop: 8,
  },
  rewardsHeaderTag: {
    fontSize: 11,
    fontWeight: '900',
    color: '#64748b',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  rewardsMainTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  rewardsCardsStack: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    gap: 14,
    marginVertical: 'auto',
  },
  rewardBlackCardWrap: {
    width: '100%',
    borderRadius: 26,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  cardCenterContent: {
    alignItems: 'center',
    zIndex: 10,
  },
  cashbackAmountText: {
    fontSize: 42,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
  },
  silverPillBadgeGradient: {
    marginTop: 10,
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  silverPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  cardSublineText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#cbd5e1',
    marginTop: 10,
    letterSpacing: 0.2,
  },

  ciPointsValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  ciPointsAmountText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  ciPointsLabelSuffix: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fde047',
  },
  goldPillBadgeGradient: {
    marginTop: 10,
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#fde68a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  goldPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#78350f',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },

  /* Bottom CTA Wrap */
  rewardStoreBtnWrap: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    paddingBottom: 6,
  },
  exploreStoreBtn: {
    width: '100%',
    height: 52,
    borderRadius: 18,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  exploreStoreBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#ffffff',
  },
});
