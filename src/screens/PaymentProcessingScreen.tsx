import '@/utils/applyGlobalFont';
import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Path,
  Rect,
  Polyline,
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Reward3DCanvas } from '@/components/rewards/Reward3DCanvas';
import { CikkaAuroraGlow } from '@/components/pay/CikkaAuroraGlow';
import { calculateClientCikkaPayRewards } from '@/constants/cikkaPayRewards';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const SCREEN_HEIGHT = Math.min(WIN_HEIGHT || 844, 900);

export interface PaymentProcessingScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function PaymentProcessingScreen({
  onNavigate,
  onBack,
  data,
}: PaymentProcessingScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 24) + 12;
  const bottomPadding = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);

  // Extract payment details from route params
  const rawAmount = data?.amount || '28,450.00';
  const cleanAmount = rawAmount.replace('₹', '').trim() || '28,450.00';
  const numAmount = parseFloat(cleanAmount.replace(/,/g, '')) || 28450;
  const method = data?.method || 'Google Pay';

  // Stage state: 'processing' -> 'telemetry' -> 'rewards'
  const [stage, setStage] = useState<'processing' | 'telemetry' | 'rewards'>('processing');
  const [isSweepingUp, setIsSweepingUp] = useState(false);
  const [procTitle, setProcTitle] = useState(`Redirecting to ${method}...`);
  const [procSubtext, setProcSubtext] = useState(`Opening secure gateway for ₹${cleanAmount}`);

  // Partner TXN ID & Formatted Timestamp
  const [partnerTxnId] = useState(
    () => 'TXN' + Math.floor(100000000000 + Math.random() * 900000000000)
  );
  const [timestamp] = useState(() => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${dateStr}, ${timeStr}`;
  });

  // Animation values
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const auroraDriftAnim = useRef(new Animated.Value(0)).current;
  const auroraSweepUp = useRef(new Animated.Value(0)).current;

  // Telemetry entrance animations
  const telemetryFade = useRef(new Animated.Value(0)).current;
  const telemetryY = useRef(new Animated.Value(24)).current;

  // Rewards entrance animations
  const rewardsFade = useRef(new Animated.Value(0)).current;
  const card1Y = useRef(new Animated.Value(120)).current;
  const card1Scale = useRef(new Animated.Value(0.7)).current;
  const card1Rotate = useRef(new Animated.Value(-8)).current;

  const card2Y = useRef(new Animated.Value(150)).current;
  const card2Scale = useRef(new Animated.Value(0.65)).current;
  const card2Rotate = useRef(new Animated.Value(10)).current;

  // Count-up display numbers
  const isUtilityPayment = data?.category && data.category !== 'Credit Card' && data.category !== 'credit_card';
  const [awardedRewards, setAwardedRewards] = useState(() => calculateClientCikkaPayRewards(numAmount, isUtilityPayment ? 'utility' : 'credit_card'));
  const [displayCashback, setDisplayCashback] = useState(0);
  const [displayCiPoints, setDisplayCiPoints] = useState(0);

  // 1. Processing Loop & Stage Transitions
  useEffect(() => {
    // Spinner rotation
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Pulse core dot
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Aurora ambient wave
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

    // Step A: 700ms - Title changes to Verifying status
    const t1 = setTimeout(() => {
      setProcTitle('Verifying transaction status...');
      setProcSubtext('Validating NPCI settlement & bank authorization...');
    }, 700);

    // Step B: 1400ms - Aurora sweep up across screen
    const t2 = setTimeout(() => {
      setIsSweepingUp(true);
    }, 1400);

    // Step C: 2200ms - Transition to Screen 2 (Telemetry)
    const t3 = setTimeout(() => {
      setStage('telemetry');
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

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  // 2. Transition to Screen 3 (Rewards)
  const handleRevealRewards = () => {
    setStage('rewards');

    card1Y.setValue(120);
    card1Scale.setValue(0.7);
    card1Rotate.setValue(-8);

    card2Y.setValue(150);
    card2Scale.setValue(0.65);
    card2Rotate.setValue(10);

    Animated.parallel([
      Animated.timing(rewardsFade, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.spring(card1Y, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
        Animated.spring(card1Scale, { toValue: 1, friction: 5, tension: 130, useNativeDriver: true }),
        Animated.spring(card1Rotate, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.delay(120),
        Animated.parallel([
          Animated.spring(card2Y, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
          Animated.spring(card2Scale, { toValue: 1, friction: 5, tension: 130, useNativeDriver: true }),
          Animated.spring(card2Rotate, { toValue: 0, friction: 6, tension: 120, useNativeDriver: true }),
        ]),
      ]),
    ]).start();

    // Silky slow count-up animation for cashback & CI points (Official Cikka Pay Rewards Engine)
    const isUtilityPayment = data?.category && data.category !== 'Credit Card' && data.category !== 'credit_card';
    const rewardCalc = calculateClientCikkaPayRewards(numAmount, isUtilityPayment ? 'utility' : 'credit_card');
    const targetCashback = rewardCalc.cashback;
    const targetCiPoints = rewardCalc.ciPoints;
    setAwardedRewards({ cashback: targetCashback, ciPoints: targetCiPoints, hasCashback: rewardCalc.hasCashback });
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

  const handleFinish = () => {
    if (onNavigate) {
      onNavigate('rewards', {
        unlockedCashback: awardedRewards.cashback,
        unlockedCiPoints: awardedRewards.ciPoints,
        source: 'cikka-pay-reward',
      });
    } else {
      onBack?.();
    }
  };

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.15],
  });
  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1.0],
  });

  const auroraTranslateY1 = auroraDriftAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const auroraScale1 = auroraDriftAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });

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

  const card1RotString = card1Rotate.interpolate({
    inputRange: [-10, 0, 10],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const card2RotString = card2Rotate.interpolate({
    inputRange: [-10, 0, 10],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  return (
    <View
      style={[
        styles.container,
        stage === 'rewards' ? styles.containerWhite : styles.containerDark,
      ]}
    >
      <StatusBar barStyle={stage === 'rewards' ? 'dark-content' : 'light-content'} />

      {/* ── MINIMAL LUXURY PURPLE GRADIENT BACKGROUND (EXACT SCREENSHOT 1) ── */}
      {stage !== 'rewards' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <LinearGradient
            colors={['#180718', '#220b22', '#2a143b', '#2d1844', '#230c2f', '#180718']}
            locations={[0, 0.22, 0.45, 0.65, 0.85, 1]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient
                id="htmlProcBg"
                cx="50%"
                cy="36%"
                rx="75%"
                ry="50%"
                fx="50%"
                fy="36%"
              >
                <Stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.22" />
                <Stop offset="45%" stopColor="#c026d3" stopOpacity="0.08" />
                <Stop offset="100%" stopColor="#180718" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#htmlProcBg)" />
          </Svg>
        </View>
      )}

      {/* ── DYNAMIC VIBRANT LOWER AURORA GLOW (ALL V.1.0.0. HTML) ── */}
      {stage === 'processing' && (
        <CikkaAuroraGlow isSweepingUp={isSweepingUp} />
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* ── SCREEN 1: DYNAMIC PROCESSING & REDIRECTION STATE ── */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {stage === 'processing' && (
        <View style={styles.centerStageWrap}>
          {/* Spinner & Core Pulse Dot (52px ring, 10px dot) */}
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

          {/* iOS Home Indicator Bar */}
          <View style={[styles.homeIndicatorBar, { bottom: Math.max(insets.bottom, 12) }]} />
        </View>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* ── SCREEN 2: PAYMENT SUCCESSFUL TELEMETRY STATE ── */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {stage === 'telemetry' && (
        <Animated.View
          style={[
            styles.telemetryContainer,
            {
              paddingTop: topPadding + 20,
              paddingBottom: bottomPadding + 10,
              opacity: telemetryFade,
              transform: [{ translateY: telemetryY }],
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.telemetryContent} pointerEvents="box-none">
            {/* Success Status Header */}
            <View style={styles.telemetryHeader}>
              <Text style={styles.telemetryStatusTag}>TRANSACTION COMPLETE</Text>
              <Text style={styles.telemetryMainAmount}>₹{cleanAmount}</Text>
              <Text style={styles.telemetryMethodText}>Settled via {method} UPI</Text>
            </View>

            {/* Frameless Executive Telemetry Table */}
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

            {/* Action Button: Get Rewards */}
            <TouchableOpacity
              style={styles.getRewardsBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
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

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* ── SCREEN 3: 3D GOLD COIN & BANKNOTE REWARD EXPERIENCE (Point3d.html) ── */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {stage === 'rewards' && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#050408', zIndex: 100, elevation: 50 }]}>
          <Reward3DCanvas
            cashbackAmount={awardedRewards.cashback}
            ciPointsAmount={awardedRewards.ciPoints}
            hasCashback={awardedRewards.hasCashback}
            billTitle={data?.bank ? `${data.bank} Bill Payment` : 'HDFC Bank Bill Payment'}
            subtitleCashback={`Instant Cash Credit for ${data?.bank ? `${data.bank} Bill Payment` : 'HDFC Bank Bill Payment'}`}
            subtitleCiPoints={`Rewards Credited for ${data?.bank ? `${data.bank} Bill Payment` : 'HDFC Bank Bill Payment'}`}
            onExploreStore={handleFinish}
            onClose={handleFinish}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    ...Platform.select({
      web: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 99999,
      } as any,
    }),
  },
  containerDark: {
    backgroundColor: '#180718',
  },
  containerWhite: {
    backgroundColor: '#ffffff',
  },

  /* ── 1. Processing Screen (All V.1.0.0. HTML) ── */
  centerStageWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 10,
    marginTop: -20,
  },
  spinnerContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  spinnerOuterRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderTopColor: '#ffffff',
  },
  spinnerInnerDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ffffff',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 3,
  },
  homeIndicatorBar: {
    position: 'absolute',
    alignSelf: 'center',
    width: 134,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  procTextWrap: {
    alignItems: 'center',
    width: '100%',
  },
  procTitleText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 6,
  },
  procSubText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#cbd5e1',
    textAlign: 'center',
  },

  /* ── 2. Telemetry Screen ── */
  telemetryContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    zIndex: 99,
    elevation: 50,
  },
  telemetryContent: {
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
    fontFamily: 'Inter_700Bold',
    color: '#ffffff',
    letterSpacing: 0.8,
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
    elevation: 60,
    zIndex: 100,
  },
  getRewardsBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#09090b',
  },

  /* ── 3. Rewards Screen (Signature White Background) ── */
  rewardsContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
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
