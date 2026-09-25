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

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16) + 12;

  // Extract payment details from route params
  const rawAmount = data?.amount || '28,450.00';
  const cleanAmount = rawAmount.replace('₹', '').trim() || '28,450.00';
  const numAmount = parseFloat(cleanAmount.replace(/,/g, '')) || 28450;
  const method = data?.method || 'Google Pay';

  // Stage state: 'processing' -> 'telemetry' -> 'rewards'
  const [stage, setStage] = useState<'processing' | 'telemetry' | 'rewards'>('processing');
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
      Animated.timing(auroraSweepUp, {
        toValue: 1,
        duration: 800,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }).start();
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

    // Silky slow count-up animation for cashback & CI points
    const targetCashback = Math.round(numAmount);
    const targetCiPoints = Math.round(numAmount * 10);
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
      onNavigate('rewards');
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
    outputRange: [0.85, 1.3],
  });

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

      {/* ── ACTUAL FULL-SCREEN SVG RADIAL GRADIENT BACKGROUNDS ── */}

      {/* 1. Screen 1 Processing Background Gradient */}
      {stage === 'processing' && (
        <View style={StyleSheet.absoluteFill}>
          <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient
                id="procRadialBg"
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
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#procRadialBg)" />
          </Svg>
        </View>
      )}

      {/* 2. Screen 2 Telemetry Background Gradient */}
      {stage === 'telemetry' && (
        <View style={StyleSheet.absoluteFill}>
          <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient
                id="procTelemetryBg"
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
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#procTelemetryBg)" />
          </Svg>
        </View>
      )}

      {/* ── FULL-SCREEN MULTI-COLOUR AURORA SVG GLOW (ZERO BANDING) ── */}
      {stage !== 'rewards' && (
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
                <RadialGradient id="auroraProcSvg" cx="50%" cy="100%" rx="65%" ry="70%">
                  <Stop offset="0%" stopColor="#ec4899" stopOpacity="0.55" />
                  <Stop offset="30%" stopColor="#8b5cf6" stopOpacity="0.5" />
                  <Stop offset="60%" stopColor="#f59e0b" stopOpacity="0.38" />
                  <Stop offset="80%" stopColor="#06b6d4" stopOpacity="0.25" />
                  <Stop offset="100%" stopColor="#050508" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#auroraProcSvg)" />
            </Svg>
          </Animated.View>
        </Animated.View>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* ── SCREEN 1: DYNAMIC PROCESSING & REDIRECTION STATE ── */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {stage === 'processing' && (
        <View style={styles.centerStageWrap}>
          {/* Spinner & Pulsing Core Dot */}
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
        >
          <View style={styles.telemetryContent}>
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

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* ── SCREEN 3: DUAL EXECUTIVE BLACK REWARDS ON SIGNATURE WHITE ── */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {stage === 'rewards' && (
        <Animated.View
          style={[
            styles.rewardsContainer,
            {
              paddingTop: topPadding + 20,
              paddingBottom: bottomPadding + 10,
              opacity: rewardsFade,
            },
          ]}
        >
          {/* Top Header on White Canvas */}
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
                    { translateY: card1Y },
                    { scale: card1Scale },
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
                    { translateY: card2Y },
                    { scale: card2Scale },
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
              onPress={handleFinish}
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  containerDark: {
    backgroundColor: '#050508',
  },
  containerWhite: {
    backgroundColor: '#ffffff',
  },

  /* ── Multi-Layer Aurora Glow Background System (Full bleed, NO CIRCLES) ── */
  auroraSweepContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 0.75,
    overflow: 'hidden',
  },

  /* ── 1. Processing Screen ── */
  centerStageWrap: {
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

  /* ── 2. Telemetry Screen ── */
  telemetryContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    zIndex: 10,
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
