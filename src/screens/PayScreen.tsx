import {
  AutoPayScheduleModal,
  AutoPaySuccessDetails,
  AutoPaySuccessModal,
} from '@/components/home/AutoPayScheduleModal';
import { CardItem, CikkaPayDeck3D } from '@/components/pay/CikkaPayDeck3D';
import { CikkaPayFlightControls } from '@/components/pay/CikkaPayFlightControls';
import { getBankOrBillerLogo } from '@/constants/billerLogos';
import '@/utils/applyGlobalFont';
import { setAndroidNavBarDark } from '@/utils/navigationBar';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import PaymentHistoryScreen from './PaymentHistoryScreen';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const USER_CARDS: CardItem[] = [
  {
    id: 'hdfc',
    name: 'HDFC Regalia',
    last4: '4821',
    dueText: 'in 4 days',
    balance: '₹28,450.00',
    gradient: ['#1e1b4b', '#0f172a'],
    network: 'mastercard',
  },
  {
    id: 'icici',
    name: 'ICICI Sapphiro',
    last4: '9012',
    dueText: 'in 12 days',
    balance: '₹14,200.00',
    gradient: ['#31103f', '#0c0814'],
    network: 'visa',
  },
  {
    id: 'axis',
    name: 'Axis Magnus',
    last4: '3341',
    dueText: 'in 18 days',
    balance: '₹8,900.00',
    gradient: ['#1f1b2e', '#0d111a'],
    network: 'mastercard',
  },
];

import { useCards } from '@/context/CardContext';

const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface PayScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  isActive?: boolean;
  data?: any;
  action?: string | null;
  onClearAction?: () => void;
}

export default function PayScreen({
  onNavigate,
  onBack,
  isActive = true,
  data,
  action,
  onClearAction,
}: PayScreenProps) {
  // Card Art Modal State
  const [cardArtModalVisible, setCardArtModalVisible] = useState(false);
  const [selectedCardArt, setSelectedCardArt] = useState('Obsidian Titanium');

  useEffect(() => {
    if (isActive) {
      setAndroidNavBarDark();
    }
  }, [isActive]);

  useEffect(() => {
    if (!action) return;
    const act = action.toLowerCase();
    if (act === 'cards') {
      setIsExpanded(true);
      onClearAction?.();
    } else if (act === 'due' || act === 'dues') {
      setIsExpanded(false);
      handlePayBill();
      onClearAction?.();
    } else if (act === 'card-art' || act === 'card art') {
      setCardArtModalVisible(true);
      onClearAction?.();
    }
  }, [action]);
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 24) + 6;

  const { cards: globalCards, removeCard: removeGlobalCard } = useCards();

  const cards: CardItem[] = globalCards.map((c) => ({
    id: c.id,
    name: c.name,
    last4: c.last4,
    dueText: c.dueText,
    balance: c.balance,
    gradient: c.gradient,
    network: c.network,
  }));

  const autoPayCards = globalCards.map((c, idx) => ({
    id: idx,
    name: c.name,
    last: c.last4,
    dueAmount: c.dueAmount || c.balance,
    minDue: c.minDue || '₹1,000.00',
    dueDate: c.dueDate,
    dueDay: c.dueDay,
    dueMonthIdx: c.dueMonthIdx,
    dueYear: c.dueYear,
    bankType: (c.bankType === 'hdfc' || c.bankType === 'icici' || c.bankType === 'axis' ? c.bankType : 'hdfc') as any,
  }));

  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDeckDragging, setIsDeckDragging] = useState(false);
  const expandProgress = useRef(new Animated.Value(0)).current;
  const scrollOffsetYRef = useRef(0);

  useEffect(() => {
    Animated.spring(expandProgress, {
      toValue: isExpanded ? 1 : 0,
      damping: 20,
      stiffness: 190,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [isExpanded]);

  const handleToggleExpand = () => {
    if (!isExpanded && scrollOffsetYRef.current > 10) {
      mainScrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
    setIsExpanded((prev) => !prev);
  };

  // AutoPay Modal State
  const [autoPayModalVisible, setAutoPayModalVisible] = useState(false);
  const [autoPaySuccessModalVisible, setAutoPaySuccessModalVisible] = useState(false);
  const [autoPaySuccessDetails, setAutoPaySuccessDetails] = useState<AutoPaySuccessDetails | null>(null);

  // Dedicated Payment History Subpage Modal State
  const [paymentHistoryVisible, setPaymentHistoryVisible] = useState(false);

  // Recent History Receipt Popup State
  const [selectedTx, setSelectedTx] = useState<any | null>(null);
  const [sharingReceipt, setSharingReceipt] = useState(false);

  const handleShareReceipt = async (tx: any) => {
    if (sharingReceipt || !tx) return;
    setSharingReceipt(true);
    try {
      await Share.share({
        message: `${tx.amount} of ${tx.name} bill has been paid\n\nTransaction ID: ${tx.referenceId}\nDate & Time: ${tx.dateStr}\nCategory: ${tx.category}\nPayment Method: ${tx.paymentMethod}\nStatus: ${tx.status}`,
        title: `Cikka Receipt - ${tx.name}`,
      });
    } catch (_err) {
      // Ignored
    } finally {
      setSharingReceipt(false);
    }
  };

  // Card Removal Blurred Confirmation Popup State
  const [cardToRemove, setCardToRemove] = useState<CardItem | null>(null);

  const prevCardsLenRef = useRef(cards.length);
  useEffect(() => {
    if (cards.length > prevCardsLenRef.current) {
      // New card added! Auto-focus on rightmost (last) card
      setCurrentCardIdx(cards.length - 1);
    } else if (currentCardIdx >= cards.length && cards.length > 0) {
      setCurrentCardIdx(cards.length - 1);
    }
    prevCardsLenRef.current = cards.length;
  }, [cards.length]);

  // Scroll to history when requested
  useEffect(() => {
    if (data?.scrollTo === 'history' || data?.tab === 'history') {
      setTimeout(() => {
        mainScrollViewRef.current?.scrollToEnd({ animated: true });
      }, 350);
    }
  }, [data]);

  const mainScrollViewRef = useRef<ScrollView>(null);
  const isFirstRender = useRef(true);
  const prevActiveRef = useRef(isActive);

  // Choreographed Entrance Animation matching HTML:
  // blackSection: 0.44s cubic-bezier(0.16, 1, 0.3, 1), translateY -18->0, opacity 0->1
  // whiteSheet: delay 0.06s, 0.52s cubic-bezier(0.16, 1, 0.3, 1), translateY 24->0, opacity 0->1
  // deckWrapper: delay 0.10s, 0.56s cubic-bezier(0.16, 1, 0.3, 1), translateY 20->0, scale 0.94->1, opacity 0->1
  // Fast instant display — zero latency switching
  const headerAnim = useRef(new Animated.Value(1)).current;
  const sheetAnim = useRef(new Animated.Value(1)).current;
  const deckAnim = useRef(new Animated.Value(1)).current;
  const item1Anim = useRef(new Animated.Value(1)).current;
  const item2Anim = useRef(new Animated.Value(1)).current;
  const item3Anim = useRef(new Animated.Value(1)).current;
  const item4Anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    headerAnim.setValue(1);
    sheetAnim.setValue(1);
    deckAnim.setValue(1);
    item1Anim.setValue(1);
    item2Anim.setValue(1);
    item3Anim.setValue(1);
    item4Anim.setValue(1);
  }, [isActive]);

  const headerOpacity = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });
  const headerTranslateY = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-18, 0],
  });
  const headerScale = 1;

  const deckOpacity = deckAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });
  const deckTranslateY = deckAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [22, 0],
  });
  const deckScale = deckAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  const sheetOpacity = 1; // Solid white canvas remains visible to prevent black screen!
  const sheetTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  const currentCard = cards[currentCardIdx];

  const handlePayBill = () => {
    if (!currentCard) return;
    onNavigate?.('payment-options', {
      amount: currentCard.balance,
      cardName: currentCard.name,
      dueText: currentCard.dueText,
      from: 'pay',
    });
  };

  const SERVICE_ROUTE_MAP: Record<string, string> = {
    'Mobile Recharge': 'mobile-recharge',
    'Mobile Postpaid': 'mobile-recharge',
    'Electricity': 'electricity',
    'DTH': 'dth',
    'Broadband': 'cikka-pay-service',
    'Cable TV': 'cable-tv',
    'Water': 'water',
    'Piped Gas': 'piped-gas',
    'Book Cylinder': 'book-cylinder',
    'Credit Card': 'cikka-pay-service',
    'Loan Repayment': 'loan-repayment',
    'Insurance': 'insurance',
    'Recurring Deposit': 'cikka-pay-service',
    'FASTag': 'fastag',
    'Metro': 'cikka-pay-service',
    'EV Charging': 'cikka-pay-service',
    'Municipal Taxes': 'taxes',
    'Taxes': 'taxes',
    'Housing Society': 'cikka-pay-service',
    'Traffic Challan': 'cikka-pay-service',
    'GST Payment': 'gst-payment',
    'Education Fees': 'cikka-pay-service',
    'Clubs': 'cikka-pay-service',
    'Hospital': 'cikka-pay-service',
    'Subscription': 'cikka-pay-service',
  };

  const handleServicePress = (serviceName: string) => {
    const route = SERVICE_ROUTE_MAP[serviceName] || 'cikka-pay-service';
    onNavigate?.(route, { category: serviceName, title: serviceName });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={mainScrollViewRef}
        scrollEnabled={!isDeckDragging}
        style={styles.mainScrollView}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
        bounces={!isExpanded}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollOffsetYRef.current = e.nativeEvent.contentOffset.y;
        }}
      >
        {/* ── 1. UPPER BLACK STAGE (Height adjusted to shift white sheet further upwards) ── */}
        <Animated.View
          style={[
            styles.blackSection,
            {
              paddingTop: topPadding,
              height: 245 + topPadding,
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          {/* Seamless ambient purple glow matching HomeScreen & luxury fintech palette */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#09090B',
                overflow: 'hidden',
                ...(Platform.OS === 'web'
                  ? {
                    backgroundImage:
                      'radial-gradient(ellipse 105% 90% at 52% 5%, rgba(40, 24, 61, 0.78) 0%, rgba(33, 22, 49, 0.68) 30%, rgba(27, 20, 39, 0.42) 55%, rgba(9, 9, 11, 0.12) 78%, rgba(9, 9, 11, 0) 100%)',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: '100% 100%',
                  }
                  : {}),
              } as any,
            ]}
            pointerEvents="none"
          >
            {Platform.OS !== 'web' && (
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient
                    id="payAmbientPurpleGlow"
                    cx="52%"
                    cy="5%"
                    rx="105%"
                    ry="90%"
                    r="105%"
                    fx="52%"
                    fy="5%"
                  >
                    <Stop offset="0%" stopColor="#28183D" stopOpacity={0.78} />
                    <Stop offset="30%" stopColor="#211631" stopOpacity={0.68} />
                    <Stop offset="55%" stopColor="#1B1427" stopOpacity={0.42} />
                    <Stop offset="78%" stopColor="#09090B" stopOpacity={0.12} />
                    <Stop offset="100%" stopColor="#09090B" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#payAmbientPurpleGlow)" />
              </Svg>
            )}
          </View>

          {/* Top Header Row with entrance animation */}
          <Animated.View
            style={[
              styles.headerRow,
              {
                opacity: headerOpacity,
                transform: [
                  { translateY: headerTranslateY },
                  { scale: headerScale },
                ],
              },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.titleRow}>
                <Text style={styles.headerTitleText}>Cikka Pay</Text>
                <View style={styles.purpleDot} />
              </View>
              <Text style={styles.cardsCountText}>Your Cards ({cards.length})</Text>
            </View>

            <TouchableOpacity
              style={styles.addCardBtn}
              activeOpacity={0.85}
              onPress={() => onNavigate?.('add-card')}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="12" y1="5" x2="12" y2="19" />
                <Line x1="5" y1="12" x2="19" y2="12" />
              </Svg>
              <Text style={styles.addCardBtnText}>Add</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* ── 2. 3D HORIZONTAL ARC CAROUSEL DECK (Overlaps bottom boundary) ── */}
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.deckAnimatedWrapper,
              {
                opacity: deckOpacity,
                transform: [
                  { translateY: deckTranslateY },
                  { scale: deckScale },
                ],
              },
            ]}
          >
            <CikkaPayDeck3D
              cards={cards}
              currentIndex={currentCardIdx}
              onCardChange={setCurrentCardIdx}
              isExpanded={isExpanded}
              onToggleExpand={handleToggleExpand}
              onDragStart={() => setIsDeckDragging(true)}
              onDragEnd={() => setIsDeckDragging(false)}
            />
          </Animated.View>
        </Animated.View>

        {/* ── 3. LOWER WHITE SHEET (Curved 36px Canvas) ── */}
        <Animated.View
          style={[
            styles.whiteSheet,
            {
              opacity: sheetOpacity,
              transform: [
                { translateY: sheetTranslateY },
              ],
            },
          ]}
        >
          <View style={[styles.sheetContent, { paddingBottom: Math.max(insets.bottom + 155, 195) }]}>
            {/* ── EXPANDED CARD FLIGHT CONTROLS (Slides up from downwards) ── */}
            <Animated.View
              pointerEvents={isExpanded ? 'auto' : 'none'}
              style={[
                styles.expandedContainer,
                {
                  opacity: expandProgress.interpolate({
                    inputRange: [0, 0.25, 1],
                    outputRange: [0, 0.45, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      translateY: expandProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [32, 0],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            >
              <CikkaPayFlightControls
                onPayBill={handlePayBill}
                onSchedule={() => setAutoPayModalVisible(true)}
                onViewDetails={() => onNavigate?.('payment-options', { from: 'pay' })}
                onCreditLimit={() => onNavigate?.('payment-options', { from: 'pay' })}
                onStatement={() => onNavigate?.('payment-options', { from: 'pay' })}
                onCardArt={() => setCardArtModalVisible(true)}
                onRemoveCard={() => setCardToRemove(currentCard)}
                onClose={() => setIsExpanded(false)}
                progressAnim={expandProgress}
              />
            </Animated.View>

            {/* ── DEFAULT CIKKA PAY SECTIONS CASCADE ── */}
            <Animated.View
              pointerEvents={isExpanded ? 'none' : 'auto'}
              style={[
                styles.defaultContentWrap,
                {
                  opacity: expandProgress.interpolate({
                    inputRange: [0, 0.35],
                    outputRange: [1, 0],
                    extrapolate: 'clamp',
                  }),
                },
              ]}
            >
              {/* Refined Luxury Helper Instruction (Matches Image 1) */}
              <View style={styles.instructionWrap}>
                <Text style={styles.instructionText}>
                  Tap on a card for detail &amp; action
                </Text>
              </View>

              {/* High-Contrast Executive Quick-Pay Card Widget */}
              <Animated.View
                style={[
                  styles.quickPayCard,
                  {
                    opacity: item1Anim,
                    transform: [
                      {
                        translateY: item1Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.quickPayInner}
                  activeOpacity={0.88}
                  onPress={handlePayBill}
                >
                  <View style={styles.quickPayLeft}>
                    <Text style={styles.quickPayTag}>
                      UPCOMING · {currentCard?.dueText ? currentCard.dueText.toUpperCase() : 'DUE IN 4D'}
                    </Text>
                    <View style={styles.quickPayAmountRow}>
                      <Text style={styles.quickPayAmount}>{currentCard?.balance || '₹28,450'}</Text>
                      <Text style={styles.quickPayBankName}>{currentCard?.name || 'HDFC Bank'}</Text>
                    </View>
                  </View>
                  <View style={styles.quickPayNowBtn} pointerEvents="none">
                    <Text style={styles.quickPayNowBtnText}>Pay Now</Text>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </View>
                </TouchableOpacity>
              </Animated.View>

              {/* SEGMENT 1: RECHARGE & BILLS (4-Column Grid) */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  {
                    opacity: item2Anim,
                    transform: [
                      {
                        translateY: item2Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.segmentHeading}>RECHARGE &amp; UTILITIES</Text>
                <View style={styles.grid4}>
                  {/* 1. Mobile Postpaid */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Mobile Postpaid')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="6" y="2" width="12" height="20" rx="3" />
                        <Line x1="12" y1="18" x2="12.01" y2="18" strokeWidth={2.5} />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Mobile{'\n'}Postpaid</Text>
                  </TouchableOpacity>

                  {/* 2. Electricity */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Electricity')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Polygon points="13 2 4 13 11 13 10 22 20 11 13 11 14 2" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Electricity</Text>
                  </TouchableOpacity>

                  {/* 3. DTH */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('DTH')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M4 11a9 9 0 0 1 9 9" />
                        <Path d="M4 4a16 16 0 0 1 16 16" />
                        <Circle cx="5" cy="19" r="1.2" fill="#000000" stroke="#000000" strokeWidth={1} />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>DTH</Text>
                  </TouchableOpacity>

                  {/* 4. Broadband */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Broadband')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M5 12.55a11 11 0 0 1 14.08 0" />
                        <Path d="M1.42 9a16 16 0 0 1 21.16 0" />
                        <Path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                        <Line x1="12" y1="20" x2="12.01" y2="20" strokeWidth={2.5} />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Broadband</Text>
                  </TouchableOpacity>

                  {/* 5. Water */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Water')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 2.5C12 2.5 5.5 10 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Water</Text>
                  </TouchableOpacity>

                  {/* 6. Piped Gas */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Piped Gas')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 3.5c-2.4 3.8-4.2 6.2-4.2 9a4.2 4.2 0 0 0 8.4 0c0-2.8-1.8-5.2-4.2-9z" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Piped Gas</Text>
                  </TouchableOpacity>

                  {/* 7. Book Cylinder */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Book Cylinder')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="7.5" y="6" width="9" height="15" rx="3.5" />
                        <Path d="M9.5 6V3.5h5V6" />
                        <Line x1="10" y1="3.5" x2="14" y2="3.5" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Book{'\n'}Cylinder</Text>
                  </TouchableOpacity>

                  {/* 8. Cable TV */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Cable TV')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="3" y="7" width="18" height="14" rx="3" />
                        <Polyline points="8 2 12 7 16 2" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Cable TV</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* SEGMENT 2: FINANCE & CARDS */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  {
                    opacity: item3Anim,
                    transform: [
                      {
                        translateY: item3Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.segmentHeading}>FINANCE &amp; CARDS</Text>
                <View style={styles.grid4}>
                  {/* 1. Credit Card */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Credit Card')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="2" y="5" width="20" height="14" rx="3" />
                        <Line x1="2" y1="10" x2="22" y2="10" />
                        <Line x1="6" y1="15" x2="10" y2="15" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Credit Card</Text>
                  </TouchableOpacity>

                  {/* 2. Loan Repayment */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Loan Repayment')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="2" y="6" width="20" height="12" rx="2.5" />
                        <Circle cx="12" cy="12" r="2" />
                        <Line x1="6" y1="12" x2="6.01" y2="12" strokeWidth={2.5} />
                        <Line x1="18" y1="12" x2="18.01" y2="12" strokeWidth={2.5} />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Loan{'\n'}Repayment</Text>
                  </TouchableOpacity>

                  {/* 3. Insurance */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Insurance')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Insurance</Text>
                  </TouchableOpacity>

                  {/* 4. Recurring Deposit */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Recurring Deposit')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Circle cx="12" cy="12" r="9" />
                        <Path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1" />
                        <Line x1="12" y1="6" x2="12" y2="8" />
                        <Line x1="12" y1="16" x2="12" y2="18" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Recurring{'\n'}Deposit</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* SEGMENT 3: TRAVEL & COMMUTE */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  {
                    opacity: item3Anim,
                    transform: [
                      {
                        translateY: item3Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.segmentHeading}>TRAVEL &amp; COMMUTE</Text>
                <View style={styles.grid4}>
                  {/* 1. FASTag */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('FASTag')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="4" y="4" width="16" height="16" rx="3" />
                        <Line x1="8" y1="9" x2="16" y2="9" />
                        <Line x1="8" y1="13" x2="13" y2="13" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>FASTag</Text>
                  </TouchableOpacity>

                  {/* 2. Metro */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Metro')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="4" y="3" width="16" height="15" rx="3" />
                        <Line x1="4" y1="11" x2="20" y2="11" />
                        <Circle cx="8" cy="15" r="1.2" fill="#000" />
                        <Circle cx="16" cy="15" r="1.2" fill="#000" />
                        <Line x1="7" y1="18" x2="5" y2="21" />
                        <Line x1="17" y1="18" x2="19" y2="21" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Metro Card</Text>
                  </TouchableOpacity>

                  {/* 3. EV Charging */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('EV Charging')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="4" y="3" width="10" height="18" rx="2.5" />
                        <Path d="m8 10 3-4v4h3l-3 4v-4H8z" fill="#000" />
                        <Path d="M14 9h3a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2" />
                        <Line x1="21" y1="15" x2="21" y2="17" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>EV Charging</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* SEGMENT 4: CIVIC & HOUSING */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  {
                    opacity: item3Anim,
                    transform: [
                      {
                        translateY: item3Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.segmentHeading}>CIVIC &amp; HOUSING</Text>
                <View style={styles.grid4}>
                  {/* 1. Municipal Taxes */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Municipal Taxes')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <Polyline points="14 2 14 8 20 8" />
                        <Line x1="9" y1="12" x2="15" y2="12" />
                        <Line x1="9" y1="15.5" x2="15" y2="15.5" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Municipal{'\n'}Taxes</Text>
                  </TouchableOpacity>

                  {/* 2. Housing Society */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Housing Society')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="4" y="2" width="16" height="20" rx="2.5" />
                        <Line x1="8" y1="6" x2="8.01" y2="6" strokeWidth={2.5} />
                        <Line x1="12" y1="6" x2="12.01" y2="6" strokeWidth={2.5} />
                        <Line x1="16" y1="6" x2="16.01" y2="6" strokeWidth={2.5} />
                        <Line x1="8" y1="10" x2="8.01" y2="10" strokeWidth={2.5} />
                        <Line x1="12" y1="10" x2="12.01" y2="10" strokeWidth={2.5} />
                        <Line x1="16" y1="10" x2="16.01" y2="10" strokeWidth={2.5} />
                        <Path d="M10 22v-3h4v3" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Housing{'\n'}Society</Text>
                  </TouchableOpacity>

                  {/* 3. Traffic Challan */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Traffic Challan')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <Line x1="12" y1="8" x2="12" y2="12" strokeWidth={2.2} />
                        <Circle cx="12" cy="15.5" r="1.2" fill="#000" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Traffic{'\n'}Challan</Text>
                  </TouchableOpacity>

                  {/* 4. GST Payment */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('GST Payment')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M7 20V10a5 5 0 0 1 10 0v10" />
                        <Line x1="4" y1="20" x2="20" y2="20" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>GST Payment</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* SEGMENT 5: EDUCATION & SERVICES */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  {
                    opacity: item3Anim,
                    transform: [
                      {
                        translateY: item3Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.segmentHeading}>EDUCATION &amp; SERVICES</Text>
                <View style={styles.grid4}>
                  {/* 1. Education Fees */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Education Fees')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                        <Path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Education{'\n'}Fees</Text>
                  </TouchableOpacity>

                  {/* 2. Clubs & Associations */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Clubs')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <Circle cx="9" cy="7" r="4" />
                        <Path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                        <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Clubs &amp;{'\n'}Societies</Text>
                  </TouchableOpacity>

                  {/* 3. Hospital Bills */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Hospital')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="3" y="3" width="18" height="18" rx="3.5" />
                        <Line x1="12" y1="8" x2="12" y2="16" strokeWidth={2.4} />
                        <Line x1="8" y1="12" x2="16" y2="12" strokeWidth={2.4} />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Hospital{'\n'}Bills</Text>
                  </TouchableOpacity>

                  {/* 4. Subscriptions */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Subscription')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="3" y="5" width="18" height="14" rx="3" />
                        <Polygon points="10 8 16 12 10 16 10 8" fill="#000000" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Subscriptions</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* SEGMENT 4: RECENT HISTORY */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  {
                    opacity: item4Anim,
                    transform: [
                      {
                        translateY: item4Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.historyHeaderRow}>
                  <Text style={styles.segmentHeading}>RECENT HISTORY</Text>
                  <TouchableOpacity
                    style={styles.seeMoreBtn}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (onNavigate) {
                        onNavigate('payment-history', { from: 'pay' });
                      } else {
                        setPaymentHistoryVisible(true);
                      }
                    }}
                  >
                    <Text style={styles.seeMoreLink}>See More</Text>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </TouchableOpacity>
                </View>

                {/* 1. HDFC Regalia Bill */}
                <TouchableOpacity
                  style={styles.historyCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    setSelectedTx({
                      id: 'hdfc_regalia_tx',
                      name: 'HDFC Regalia Bill',
                      amount: '₹45,230.00',
                      dateStr: '14 Sep 2026, 02:45 PM',
                      category: 'Credit Card',
                      paymentMethod: 'Net Banking',
                      status: 'Completed',
                      referenceId: 'CIK-TX-984210',
                      pointsEarned: 27138,
                    })
                  }
                >
                  <View style={styles.historyIconBox}>
                    <Image
                      source={getBankOrBillerLogo('HDFC Regalia Bill', 'Credit Card')}
                      style={{ width: 28, height: 28 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.historyCenter}>
                    <Text style={styles.historyTitleText}>HDFC Regalia Bill</Text>
                    <Text style={styles.historyDateText}>14 Sep • Credit Card</Text>
                  </View>
                  <Text style={styles.historyAmountText}>₹45,230.00</Text>
                </TouchableOpacity>

                {/* 2. Tata Power */}
                <TouchableOpacity
                  style={styles.historyCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    setSelectedTx({
                      id: 'tata_power_tx',
                      name: 'Tata Power Electricity',
                      amount: '₹3,420.00',
                      dateStr: '10 Sep 2026, 11:20 AM',
                      category: 'Electricity',
                      paymentMethod: 'UPI',
                      status: 'Completed',
                      referenceId: 'CIK-TX-883192',
                      pointsEarned: 2052,
                    })
                  }
                >
                  <View style={styles.historyIconBox}>
                    <Image
                      source={getBankOrBillerLogo('Tata Power Electricity', 'Electricity')}
                      style={{ width: 28, height: 28 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.historyCenter}>
                    <Text style={styles.historyTitleText}>Tata Power Electricity</Text>
                    <Text style={styles.historyDateText}>10 Sep • Electricity</Text>
                  </View>
                  <Text style={styles.historyAmountText}>₹3,420.00</Text>
                </TouchableOpacity>

                {/* 3. Airtel Mobile Recharge */}
                <TouchableOpacity
                  style={styles.historyCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    setSelectedTx({
                      id: 'airtel_mobile_tx',
                      name: 'Airtel Mobile Recharge',
                      amount: '₹999.00',
                      dateStr: '02 Sep 2026, 06:15 PM',
                      category: 'Mobile',
                      paymentMethod: 'Credit Card',
                      status: 'Completed',
                      referenceId: 'CIK-TX-774019',
                      pointsEarned: 599,
                    })
                  }
                >
                  <View style={styles.historyIconBox}>
                    <Image
                      source={getBankOrBillerLogo('Airtel Mobile Recharge', 'Mobile')}
                      style={{ width: 28, height: 28 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.historyCenter}>
                    <Text style={styles.historyTitleText}>Airtel Mobile Recharge</Text>
                    <Text style={styles.historyDateText}>02 Sep • Mobile</Text>
                  </View>
                  <Text style={styles.historyAmountText}>₹999.00</Text>
                </TouchableOpacity>
              </Animated.View>
            </Animated.View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* AutoPay Modals */}
      <AutoPayScheduleModal
        visible={autoPayModalVisible}
        cards={autoPayCards}
        onClose={() => setAutoPayModalVisible(false)}
        onSuccess={(details: AutoPaySuccessDetails) => {
          setAutoPayModalVisible(false);
          setAutoPaySuccessDetails(details);
          setAutoPaySuccessModalVisible(true);
        }}
      />

      <AutoPaySuccessModal
        visible={autoPaySuccessModalVisible}
        details={autoPaySuccessDetails}
        onClose={() => setAutoPaySuccessModalVisible(false)}
      />

      {/* ── 1. PAYMENT HISTORY SUBPAGE MODAL (EXACT FROM SCREENS.HTML) ── */}
      <Modal
        visible={paymentHistoryVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPaymentHistoryVisible(false)}
      >
        <PaymentHistoryScreen
          onBack={() => setPaymentHistoryVisible(false)}
          onNavigate={(screen, data) => {
            setPaymentHistoryVisible(false);
            onNavigate?.(screen, data);
          }}
        />
      </Modal>

      {/* ── 2. CARD REMOVAL BLURRED WARNING POPUP ── */}
      <Modal
        visible={!!cardToRemove}
        transparent
        animationType="fade"
        onRequestClose={() => setCardToRemove(null)}
      >
        <View style={styles.blurModalOverlay}>
          <TouchableWithoutFeedback onPress={() => setCardToRemove(null)}>
            <BlurView
              intensity={12}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          </TouchableWithoutFeedback>

          <View style={styles.warningCardSheet}>
            <View style={styles.warningIconCircle}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M10.29 3.86L1.82 18a2 2 0 0 1 1.71 3h16.94a2 2 0 0 1 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <Line x1="12" y1="9" x2="12" y2="13" />
                <Line x1="12" y1="17" x2="12.01" y2="17" />
              </Svg>
            </View>

            <Text style={styles.warningSheetTitle}>Remove Card</Text>
            <Text style={styles.warningSheetDesc}>
              Your <Text style={{ fontWeight: '800', color: '#111827' }}>{cardToRemove?.name || 'Card'}</Text> card will be removed and you can add it further by adding the correct details.
            </Text>

            <View style={{ width: '100%', gap: 10, marginTop: 20 }}>
              <TouchableOpacity
                style={styles.warningConfirmBtn}
                activeOpacity={0.88}
                onPress={async () => {
                  if (cardToRemove) {
                    await removeGlobalCard(cardToRemove.id);
                    setCardToRemove(null);
                    setIsExpanded(false);
                  }
                }}
              >
                <Text style={styles.warningConfirmBtnText}>OK, understand</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.warningCancelBtn}
                activeOpacity={0.7}
                onPress={() => setCardToRemove(null)}
              >
                <Text style={styles.warningCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* ── 3. CARD ART & THEMES MODAL (Matching Screens.html) ── */}
      <Modal
        visible={cardArtModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCardArtModalVisible(false)}
      >
        <View style={styles.blurModalOverlay}>
          <TouchableWithoutFeedback onPress={() => setCardArtModalVisible(false)}>
            <BlurView
              intensity={12}
              tint="dark"
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
          </TouchableWithoutFeedback>

          <View style={styles.cardArtSheet}>
            <View style={styles.sheetHandleBar} />
            <View style={styles.cardArtHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardArtTitle}>Card Art &amp; Themes</Text>
                <Text style={styles.cardArtSubtitle}>
                  Personalize your luxury digital card surfaces with curated finishes.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.cardArtCloseBtn}
                onPress={() => setCardArtModalVisible(false)}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2}>
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            <View style={styles.cardArtList}>
              {[
                {
                  id: 'obsidian',
                  title: 'Obsidian Titanium',
                  desc: 'Signature luxury finish with subtle grain',
                  tag: selectedCardArt === 'Obsidian Titanium' ? 'Active' : 'Apply',
                  gradient: ['#1e1b4b', '#0f172a'],
                },
                {
                  id: 'violet',
                  title: 'Cosmic Violet Radiance',
                  desc: 'Subtle ambient lavender glow with chrome accents',
                  tag: selectedCardArt === 'Cosmic Violet Radiance' ? 'Active' : 'Apply',
                  gradient: ['#31103f', '#0c0814'],
                },
                {
                  id: 'carbon',
                  title: 'Monochrome Carbon',
                  desc: 'Deep woven carbon texture with stealth typography',
                  tag: selectedCardArt === 'Monochrome Carbon' ? 'Active' : 'Apply',
                  gradient: ['#18181b', '#09090b'],
                },
              ].map((art) => {
                const isSelected = selectedCardArt === art.title;
                return (
                  <View key={art.id} style={styles.cardArtItem}>
                    <LinearGradient
                      colors={art.gradient as any}
                      style={styles.cardArtThumb}
                    />
                    <View style={styles.cardArtInfo}>
                      <Text style={styles.cardArtItemTitle}>{art.title}</Text>
                      <Text style={styles.cardArtItemDesc}>{art.desc}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.cardArtBtn, isSelected && styles.cardArtBtnActive]}
                      onPress={() => {
                        setSelectedCardArt(art.title);
                        try { Vibration.vibrate(10); } catch (_) { }
                      }}
                    >
                      <Text style={[styles.cardArtBtnText, isSelected && styles.cardArtBtnTextActive]}>
                        {isSelected ? 'Active' : 'Apply'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      {/* ── 4. RECENT HISTORY DETAILED RECEIPT MODAL SHEET (Matching PaymentHistoryScreen) ── */}
      <Modal
        visible={!!selectedTx}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedTx(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            activeOpacity={1}
            onPress={() => setSelectedTx(null)}
          />
          {selectedTx && (
            <View style={[styles.receiptCard, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 36 : 16) + 16 }]}>
              <View style={styles.receiptTopHandle} />
              <View style={styles.receiptIconCircle}>
                <Image
                  source={getBankOrBillerLogo(selectedTx.name, selectedTx.category)}
                  style={{ width: 34, height: 34 }}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.receiptTitle}>{selectedTx.name}</Text>
              <Text style={styles.receiptAmount}>{selectedTx.amount}</Text>

              <View style={styles.receiptBadgeSuccess}>
                <View style={styles.receiptGreenDot} />
                <Text style={styles.receiptBadgeSuccessText}>Payment Successful</Text>
              </View>

              <View style={styles.receiptDetailsBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Transaction ID</Text>
                  <Text style={[styles.detailValue, styles.detailValueWrap]} selectable>
                    {selectedTx.referenceId}
                  </Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date & Time</Text>
                  <Text style={styles.detailValue}>{selectedTx.dateStr}</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailValue}>{selectedTx.category}</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Payment Method</Text>
                  <Text style={styles.detailValue}>{selectedTx.paymentMethod}</Text>
                </View>
              </View>

              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.shareReceiptBtn}
                  activeOpacity={0.8}
                  disabled={sharingReceipt}
                  onPress={() => handleShareReceipt(selectedTx)}
                >
                  {sharingReceipt ? (
                    <ActivityIndicator size="small" color="#09090b" />
                  ) : (
                    <>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2}>
                        <Circle cx="18" cy="5" r="3" />
                        <Circle cx="6" cy="12" r="3" />
                        <Circle cx="18" cy="19" r="3" />
                        <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </Svg>
                      <Text style={styles.shareReceiptBtnText}>Share Receipt</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.closeReceiptBtn}
                  activeOpacity={0.88}
                  onPress={() => setSelectedTx(null)}
                >
                  <Text style={styles.closeReceiptBtnText}>Done</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.havingIssueBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 16, right: 16 }}
                onPress={() => {
                  setSelectedTx(null);
                  if (onNavigate) {
                    onNavigate('support-concierge', { txId: selectedTx.referenceId });
                  }
                }}
              >
                <Text style={styles.havingIssueText}>Having an issue?</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* BBPS Pop-up modal removed in favor of dedicated white-theme pages */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  mainScrollContent: {
    flexGrow: 1,
    backgroundColor: '#09090B',
  },
  /* ── UPPER BLACK STAGE ── */
  blackSection: {
    width: '100%',
    backgroundColor: '#09090B',
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'visible',
    zIndex: 40,
  },
  deckAnimatedWrapper: {
    position: 'absolute',
    left: -20,
    right: -20,
    bottom: -56,
    height: 164,
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  headerLeft: {
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitleText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  purpleDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#c084fc',
    borderWidth: 1.5,
    borderColor: '#09090B',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  cardsCountText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#948ea5',
    marginTop: 2,
  },
  addCardBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  addCardBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000000',
  },

  /* ── LOWER WHITE SHEET (Curved 50px Luxury Canvas) ── */
  whiteSheet: {
    flex: 1,
    minHeight: SCREEN_HEIGHT * 0.65,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -14 },
    shadowOpacity: 0.22,
    shadowRadius: 32,
    elevation: 16,
    zIndex: 30,
  },
  sheetContent: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 82,
    paddingBottom: 195,
    position: 'relative',
  },
  expandedContainer: {
    position: 'absolute',
    top: 80,
    left: 20,
    right: 20,
    zIndex: 20,
  },
  defaultContentWrap: {
    width: '100%',
    gap: 16,
  },

  /* Refined interaction hint */
  instructionWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
    color: '#334155',
    letterSpacing: -0.1,
  },

  /* Quick-Pay Card */
  quickPayCard: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: '#ebf1fa',
    borderWidth: 1.2,
    borderColor: '#d8e2f0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  quickPayInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  quickPayLeft: {
    gap: 3,
  },
  quickPayTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#7c8ba0',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  dueSoonText: {
    color: '#64748b',
    fontWeight: '600',
  },
  quickPayAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  quickPayAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: -0.4,
  },
  quickPayBankName: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#5b6b80',
  },
  quickPayNowBtn: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  quickPayNowBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },

  /* Segments */
  segmentWrap: {
    width: '100%',
    gap: 12,
    marginTop: 10,
  },
  segmentHeading: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#50647e',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  grid4: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '23%',
    alignItems: 'center',
  },
  serviceIconSquircle: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: '#e6edf7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceItemLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#09090b',
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 15,
  },

  /* History */
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  seeMoreLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7c3aed',
  },
  historyCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e8edf6',
    marginBottom: 8,
  },
  historyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyCenter: {
    flex: 1,
    gap: 3,
  },
  historyTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#000000',
    letterSpacing: -0.2,
  },
  historyDateText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7a90',
  },
  historyAmountText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#000000',
    letterSpacing: -0.3,
  },

  /* Payment History Subpage Styles */
  historyModalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  historyModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  historyBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  historyModalScroll: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  totalSpentWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  totalSpentTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  totalSpentSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  totalSpentAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  monthSection: {
    marginBottom: 20,
  },
  monthSectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  txRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e8edf6',
    marginBottom: 10,
  },
  txRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  txIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txNameText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  txMetaText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  txAmountText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  txSuccessBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
    marginTop: 2,
  },

  /* Card Removal Warning Modal */
  blurModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 8, 20, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  warningCardSheet: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  warningIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  warningSheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  warningSheetDesc: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  warningConfirmBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  warningConfirmBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  warningCancelBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  /* ── Card Art & Themes Modal Styles ── */
  sheetHandleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  cardArtSheet: {
    width: '100%',
    backgroundColor: '#111019',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 44 : 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 24,
  },
  cardArtHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  cardArtTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  cardArtSubtitle: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.55)',
    marginTop: 4,
    lineHeight: 17,
  },
  cardArtCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  cardArtList: {
    gap: 12,
  },
  cardArtItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  cardArtThumb: {
    width: 48,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardArtInfo: {
    flex: 1,
  },
  cardArtItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  cardArtItemDesc: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
  },
  cardArtBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#ffffff',
  },
  cardArtBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  cardArtBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#09090b',
  },
  cardArtBtnTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },

  /* ── Recent History Receipt Modal Styles (Matching PaymentHistoryScreen) ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'flex-end',
  },
  receiptCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    alignItems: 'center',
  },
  receiptTopHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  receiptIconCircle: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  receiptTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    textAlign: 'center',
  },
  receiptAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: '#09090b',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  receiptBadgeSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
    marginTop: 8,
    marginBottom: 18,
  },
  receiptGreenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#059669',
  },
  receiptBadgeSuccessText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  receiptDetailsBox: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 4,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  detailValueWrap: {
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  shareReceiptBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareReceiptBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
  },
  closeReceiptBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeReceiptBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  havingIssueBtn: {
    marginTop: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: 'center',
  },
  havingIssueText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
});