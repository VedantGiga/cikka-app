import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  Platform,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Rect,
  Line,
  Circle,
  Polygon,
  Polyline,
  Path,
} from 'react-native-svg';
import { CikkaPayDeck3D, CardItem } from '@/components/pay/CikkaPayDeck3D';
import { CikkaPayFlightControls } from '@/components/pay/CikkaPayFlightControls';
import {
  AutoPayScheduleModal,
  AutoPaySuccessModal,
  AutoPaySuccessDetails,
} from '@/components/home/AutoPayScheduleModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const USER_CARDS: CardItem[] = [
  {
    id: 'hdfc',
    name: 'HDFC Regalia',
    last4: '4821',
    dueText: 'Due in 4 days',
    balance: '₹28,450.00',
    gradient: ['#1e1b4b', '#0f172a'],
    network: 'mastercard',
  },
  {
    id: 'icici',
    name: 'ICICI Sapphiro',
    last4: '9012',
    dueText: 'Due in 12 days',
    balance: '₹14,200.00',
    gradient: ['#31103f', '#0c0814'],
    network: 'visa',
  },
  {
    id: 'axis',
    name: 'Axis Magnus',
    last4: '3341',
    dueText: 'Due in 18 days',
    balance: '₹8,900.00',
    gradient: ['#1f1b2e', '#0d111a'],
    network: 'mastercard',
  },
];

const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface PayScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  isActive?: boolean;
}

export default function PayScreen({ onNavigate, onBack, isActive = true }: PayScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 24) + 6;

  const [cards] = useState<CardItem[]>(USER_CARDS);
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  // AutoPay Modal State
  const [autoPayModalVisible, setAutoPayModalVisible] = useState(false);
  const [autoPaySuccessModalVisible, setAutoPaySuccessModalVisible] = useState(false);
  const [autoPaySuccessDetails, setAutoPaySuccessDetails] = useState<AutoPaySuccessDetails | null>(null);

  const mainScrollViewRef = useRef<ScrollView>(null);
  const isFirstRender = useRef(true);
  const prevActiveRef = useRef(isActive);

  // Choreographed Entrance Animation matching HTML:
  // blackSection: 0.44s cubic-bezier(0.16, 1, 0.3, 1), translateY -18->0, opacity 0->1
  // whiteSheet: delay 0.06s, 0.52s cubic-bezier(0.16, 1, 0.3, 1), translateY 24->0, opacity 0->1
  // deckWrapper: delay 0.10s, 0.56s cubic-bezier(0.16, 1, 0.3, 1), translateY 20->0, scale 0.94->1, opacity 0->1
  // Child items stagger: delays 0.10s, 0.16s, 0.22s, 0.28s, 0.5s cubic-bezier(0.16, 1, 0.3, 1), translateY 14->0, opacity 0->1
  const headerAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const sheetAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const deckAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  // Stagger items anim
  const item1Anim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const item2Anim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const item3Anim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const item4Anim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  // Exit Animation (when returning from Pay to Home):
  // blackStage1 & deck (.stage-exiting): 0.3s cubic-bezier(0.16, 1, 0.3, 1), translateY 0->-10, scale 1->0.99, opacity 1->0
  // whiteSheet (.tab-hidden): 0.28s cubic-bezier(0.16, 1, 0.3, 1), translateY 0->-10, opacity 1->0
  const exitAnim = useRef(new Animated.Value(0)).current;

  const runEntrance = () => {
    exitAnim.setValue(0);
    headerAnim.setValue(0);
    sheetAnim.setValue(0);
    deckAnim.setValue(0);
    item1Anim.setValue(0);
    item2Anim.setValue(0);
    item3Anim.setValue(0);
    item4Anim.setValue(0);
    mainScrollViewRef.current?.scrollTo({ y: 0, animated: false });

    // 1. Header springs down (0.44s)
    Animated.timing(headerAnim, {
      toValue: 1,
      duration: 440,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();

    // 2. White sheet springs up (0.52s, delay 60ms)
    Animated.sequence([
      Animated.delay(60),
      Animated.timing(sheetAnim, {
        toValue: 1,
        duration: 520,
        easing: CUBIC_BEZIER,
        useNativeDriver: true,
      }),
    ]).start();

    // 3. 3D Card Deck springs up (0.56s, delay 100ms)
    Animated.sequence([
      Animated.delay(100),
      Animated.timing(deckAnim, {
        toValue: 1,
        duration: 560,
        easing: CUBIC_BEZIER,
        useNativeDriver: true,
      }),
    ]).start();

    // 4. Staggered cascade of content items (delays: 100ms, 160ms, 220ms, 280ms)
    const runItem = (anim: Animated.Value, delayMs: number) => {
      Animated.sequence([
        Animated.delay(delayMs),
        Animated.timing(anim, {
          toValue: 1,
          duration: 500,
          easing: CUBIC_BEZIER,
          useNativeDriver: true,
        }),
      ]).start();
    };

    runItem(item1Anim, 100);
    runItem(item2Anim, 160);
    runItem(item3Anim, 220);
    runItem(item4Anim, 280);
  };

  const runExit = () => {
    Animated.timing(exitAnim, {
      toValue: 1,
      duration: 300,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (isActive) {
        runEntrance();
      }
      return;
    }
    if (prevActiveRef.current === isActive) return;
    prevActiveRef.current = isActive;

    if (isActive) {
      runEntrance();
    } else {
      runExit();
    }
  }, [isActive]);

  const headerOpacity = Animated.multiply(
    headerAnim,
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
  );
  const headerTranslateY = Animated.add(
    headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }),
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] })
  );
  const headerScale = exitAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.99] });

  const deckOpacity = Animated.multiply(
    deckAnim,
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
  );
  const deckTranslateY = Animated.add(
    deckAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }),
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] })
  );
  const deckScale = Animated.multiply(
    deckAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }),
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.99] })
  );

  const sheetOpacity = Animated.multiply(
    sheetAnim,
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
  );
  const sheetTranslateY = Animated.add(
    sheetAnim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }),
    exitAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] })
  );

  const currentCard = cards[currentCardIdx];

  const handlePayBill = () => {
    onNavigate?.('payment-options', {
      amount: currentCard.balance,
      cardName: currentCard.name,
      dueText: currentCard.dueText,
    });
  };

  const handleServicePress = (serviceName: string) => {
    onNavigate?.('payment-options', { service: serviceName });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={mainScrollViewRef}
        style={styles.mainScrollView}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
        scrollEventThrottle={16}
      >
        {/* ── 1. UPPER BLACK STAGE (Height adjusted to shift white sheet further upwards) ── */}
        <Animated.View
          style={[
            styles.blackSection,
            {
              paddingTop: topPadding,
              height: 245 + topPadding,
              opacity: Animated.multiply(
                deckAnim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.65, 1] }),
                exitAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
              ),
            },
          ]}
        >
          <LinearGradient
            colors={['#181028', '#0e0a1b', '#06050a']}
            start={{ x: 0.65, y: 0 }}
            end={{ x: 0.35, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(168, 85, 247, 0.16)', 'rgba(99, 102, 241, 0.05)', 'transparent']}
            start={{ x: 0.85, y: 0 }}
            end={{ x: 0.15, y: 0.8 }}
            style={StyleSheet.absoluteFill}
          />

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
              activeOpacity={0.8}
              onPress={() => onNavigate?.('add-card')}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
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
              onToggleExpand={() => setIsExpanded(!isExpanded)}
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
          <View
            style={[
              styles.sheetContent,
              isExpanded && styles.sheetContentExpanded,
            ]}
          >
            {isExpanded ? (
              /* ── EXPANDED CARD FLIGHT CONTROLS ── */
              <CikkaPayFlightControls
              onPayBill={handlePayBill}
              onSchedule={() => setAutoPayModalVisible(true)}
              onViewDetails={() => onNavigate?.('payment-options')}
              onCreditLimit={() => onNavigate?.('payment-options')}
              onStatement={() => onNavigate?.('payment-options')}
              onCardArt={() => onNavigate?.('payment-options')}
              onRemoveCard={() => onNavigate?.('saved-cards')}
              onClose={() => setIsExpanded(false)}
            />
          ) : (
            /* ── DEFAULT CIKKA PAY SECTIONS CASCADE ── */
            <View style={styles.defaultContentWrap}>
              {/* Italic helper instruction */}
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
                <Text style={styles.segmentHeading}>RECHARGE &amp; BILLS</Text>
                <View style={styles.grid4}>
                  {/* 1. Mobile Recharge */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Mobile Recharge')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="6" y="2" width="12" height="20" rx="3" />
                        <Line x1="12" y1="18" x2="12.01" y2="18" strokeWidth={2.5} />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Mobile{'\n'}Recharge</Text>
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

                  {/* 4. Cable TV */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Cable TV')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="3" y="7" width="18" height="14" rx="3" />
                        <Polyline points="8 2 12 7 16 2" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Cable TV</Text>
                  </TouchableOpacity>

                  {/* 5. FASTag */}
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

                  {/* 6. Piped Gas */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Piped Gas')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 3.5c-2.4 3.8-4.2 6.2-4.2 9a4.2 4.2 0 0 0 8.4 0c0-2.8-1.8-5.2-4.2-9z" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Piped Gas</Text>
                  </TouchableOpacity>

                  {/* 7. Water */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Water')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 2.5C12 2.5 5.5 10 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Water</Text>
                  </TouchableOpacity>

                  {/* 8. Book Cylinder */}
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
                </View>
              </Animated.View>

              {/* SEGMENT 2: INSURANCE */}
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
                <Text style={styles.segmentHeading}>INSURANCE</Text>
                <View style={styles.grid4}>
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Insurance')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Insurance</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* SEGMENT 3: EMI & TAXES */}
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
                <Text style={styles.segmentHeading}>EMI &amp; TAXES</Text>
                <View style={styles.grid4}>
                  {/* 1. Loan Repayment */}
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

                  {/* 2. Taxes & Services */}
                  <TouchableOpacity style={styles.gridItem} activeOpacity={0.7} onPress={() => handleServicePress('Taxes')}>
                    <View style={styles.serviceIconSquircle}>
                      <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <Polyline points="14 2 14 8 20 8" />
                        <Line x1="9" y1="12" x2="15" y2="12" />
                        <Line x1="9" y1="15.5" x2="15" y2="15.5" />
                      </Svg>
                    </View>
                    <Text style={styles.serviceItemLabel}>Taxes &amp;{'\n'}Services</Text>
                  </TouchableOpacity>

                  {/* 3. GST Payment */}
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
                  <TouchableOpacity style={styles.seeMoreBtn} activeOpacity={0.7} onPress={() => onNavigate?.('profile')}>
                    <Text style={styles.seeMoreLink}>See More</Text>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </TouchableOpacity>
                </View>

                {/* 1. HDFC Regalia Bill */}
                <TouchableOpacity style={styles.historyCard} activeOpacity={0.8} onPress={handlePayBill}>
                  <View style={styles.historyIconBox}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="2" y="5" width="20" height="14" rx="3" />
                      <Line x1="2" y1="10" x2="22" y2="10" />
                    </Svg>
                  </View>
                  <View style={styles.historyCenter}>
                    <Text style={styles.historyTitleText}>HDFC Regalia Bill</Text>
                    <Text style={styles.historyDateText}>14 Sep • Credit Card</Text>
                  </View>
                  <Text style={styles.historyAmountText}>₹45,230.00</Text>
                </TouchableOpacity>

                {/* 2. Tata Power */}
                <TouchableOpacity style={styles.historyCard} activeOpacity={0.8} onPress={() => handleServicePress('Electricity')}>
                  <View style={styles.historyIconBox}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Polygon points="13 2 4 13 11 13 10 22 20 11 13 11 14 2" />
                    </Svg>
                  </View>
                  <View style={styles.historyCenter}>
                    <Text style={styles.historyTitleText}>Tata Power Electricity</Text>
                    <Text style={styles.historyDateText}>10 Sep • Electricity</Text>
                  </View>
                  <Text style={styles.historyAmountText}>₹3,420.00</Text>
                </TouchableOpacity>

                {/* 3. Airtel Mobile Recharge */}
                <TouchableOpacity style={styles.historyCard} activeOpacity={0.8} onPress={() => handleServicePress('Mobile Recharge')}>
                  <View style={styles.historyIconBox}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="6" y="2" width="12" height="20" rx="3" />
                      <Line x1="12" y1="18" x2="12.01" y2="18" strokeWidth={2.5} />
                    </Svg>
                  </View>
                  <View style={styles.historyCenter}>
                    <Text style={styles.historyTitleText}>Airtel Mobile Recharge</Text>
                    <Text style={styles.historyDateText}>02 Sep • Mobile</Text>
                  </View>
                  <Text style={styles.historyAmountText}>₹999.00</Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
          )}
          </View>
        </Animated.View>
      </ScrollView>

      {/* AutoPay Modals */}
      <AutoPayScheduleModal
        visible={autoPayModalVisible}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mainScrollContent: {
    flexGrow: 1,
    backgroundColor: 'transparent',
  },
  /* ── UPPER BLACK STAGE ── */
  blackSection: {
    width: '100%',
    backgroundColor: 'transparent',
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
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  cardsCountText: {
    fontSize: 14.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.65)',
    marginTop: 3,
  },
  addCardBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  addCardBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },

  /* ── LOWER WHITE SHEET ── */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(255, 255, 255, 0.9)',
    overflow: 'hidden',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: -18 },
    shadowOpacity: 0.22,
    shadowRadius: 45,
    elevation: 16,
    zIndex: 30,
  },
  sheetContent: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 130,
  },
  sheetContentExpanded: {
    paddingTop: 78,
  },
  defaultContentWrap: {
    width: '100%',
    gap: 16,
  },

  /* Italic instruction */
  instructionWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  instructionText: {
    fontSize: 12.5,
    fontStyle: 'italic',
    fontWeight: '600',
    color: '#475569',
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
    width: (SCREEN_WIDTH - 40 - 24) / 4,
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
    backgroundColor: '#e6edf7',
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
});
