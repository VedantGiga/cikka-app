import { navigateToMainTab } from '@/utils/mainNavigation';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
  LinearGradient as SvgLinearGradient,
} from 'react-native-svg';

const ANIMATION_DURATION_MS = 1900;
const STUB_HEIGHT = 43;
const NOTCH_RADIUS = 10;
const TICKET_RADIUS = 21;

// Crisp barcode bar pattern matching the ticket stub barcode aesthetic (100px wide, blended into purple)
const BARCODE_PATTERN = [
  2, 1, 3, 1, 1, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 2, 1, 3, 1, 2,
];

const formatRupees = (val: number) => {
  const safe = Math.max(0, Number(val) || 0);
  const hasDecimals = Math.abs(safe - Math.round(safe)) > 0.001;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

export interface RewardRevealViewProps {
  cashbackAmount: number;
  ciPoints: number;
  orderId?: string;
  ctaLabel?: string;
  statusLabel?: string;
  onContinue: () => void;
  onBack?: () => void;
  onOpenRewardStore?: () => void;
}

function buildTicketPath(width: number, height: number, notchY: number): string {
  const w = Math.max(width, TICKET_RADIUS * 2 + 4);
  const h = Math.max(height, TICKET_RADIUS * 2 + NOTCH_RADIUS * 2 + 4);
  const r = TICKET_RADIUS;
  const nr = NOTCH_RADIUS;
  const ny = Math.min(Math.max(notchY, r + nr + 4), h - r - nr - 4);

  return [
    `M ${r} 0`,
    `L ${w - r} 0`,
    `Q ${w} 0 ${w} ${r}`,
    `L ${w} ${ny - nr}`,
    `A ${nr} ${nr} 0 0 0 ${w} ${ny + nr}`,
    `L ${w} ${h - r}`,
    `Q ${w} ${h} ${w - r} ${h}`,
    `L ${r} ${h}`,
    `Q 0 ${h} 0 ${h - r}`,
    `L 0 ${ny + nr}`,
    `A ${nr} ${nr} 0 0 0 0 ${ny - nr}`,
    `L 0 ${r}`,
    `Q 0 0 ${r} 0`,
    'Z',
  ].join(' ');
}

const COIN_RIDGE_LINES = [
  'M46.70 5.15l11 3',
  'M49.38 5.61l11 3',
  'M52.02 6.36l11 3',
  'M54.60 7.41l11 3',
  'M57.10 8.75l11 3',
  'M59.50 10.36l11 3',
  'M61.78 12.23l11 3',
  'M63.93 14.36l11 3',
  'M65.92 16.72l11 3',
  'M67.75 19.29l11 3',
  'M69.39 22.06l11 3',
  'M70.85 25.00l11 3',
  'M72.10 28.10l11 3',
  'M73.13 31.32l11 3',
  'M73.94 34.65l11 3',
  'M74.53 38.05l11 3',
  'M74.88 41.51l11 3',
  'M75.00 45.00l11 3',
  'M74.88 48.49l11 3',
  'M74.53 51.95l11 3',
  'M73.94 55.35l11 3',
  'M73.13 58.68l11 3',
  'M72.10 61.90l11 3',
  'M70.85 65.00l11 3',
  'M69.39 67.94l11 3',
  'M67.75 70.71l11 3',
  'M65.92 73.28l11 3',
  'M63.93 75.64l11 3',
  'M61.78 77.77l11 3',
  'M59.50 79.64l11 3',
  'M57.10 81.25l11 3',
  'M54.60 82.59l11 3',
  'M52.02 83.64l11 3',
  'M49.38 84.39l11 3',
  'M46.70 84.85l11 3',
  'M44.00 85.00l11 3',
].join(' ');

const STAMP_PATH = 'M43 23 Q46 39 61 44 Q46 47 43 65 Q39 49 25 44 Q40 40 43 23Z';

function GoldRewardCoin() {
  return (
    <Svg width={76} height={76} viewBox="0 0 100 100">
      <Defs>
        <SvgLinearGradient id="edge" x1="0" y1="0" x2="0.25" y2="1">
          <Stop offset="0%" stopColor="#ffe9a0" />
          <Stop offset="28%" stopColor="#ac641a" />
          <Stop offset="50%" stopColor="#ffce64" />
          <Stop offset="72%" stopColor="#ae691c" />
          <Stop offset="100%" stopColor="#794012" />
        </SvgLinearGradient>
        <SvgLinearGradient id="rim" x1="0" y1="0" x2="0.85" y2="1">
          <Stop offset="0%" stopColor="#fff8ce" />
          <Stop offset="22%" stopColor="#ffdb77" />
          <Stop offset="47%" stopColor="#ac661d" />
          <Stop offset="64%" stopColor="#fff0a5" />
          <Stop offset="100%" stopColor="#c08228" />
        </SvgLinearGradient>
        <SvgLinearGradient id="field" x1="0" y1="0" x2="0.8" y2="1">
          <Stop offset="0%" stopColor="#99591a" />
          <Stop offset="27%" stopColor="#da9b36" />
          <Stop offset="52%" stopColor="#ffe39a" />
          <Stop offset="68%" stopColor="#f3c15b" />
          <Stop offset="100%" stopColor="#b77722" />
        </SvgLinearGradient>
      </Defs>

      {/* Soft elliptical shadow beneath the coin */}
      <Ellipse cx="52" cy="84" rx="26" ry="5" fill="#210d36" fillOpacity="0.34" />

      <G rotation={23} origin="50, 49">
        {/* Extruded metallic 3D edge */}
        <Path
          d="M44 5l11 3a31 40 0 0 1 0 80l-11-3a31 40 0 0 0 0-80Z"
          fill="url(#edge)"
          stroke="#a56522"
          strokeWidth={0.8}
        />
        {/* Thick ridged edge ticks */}
        <Path
          d={COIN_RIDGE_LINES}
          stroke="#754518"
          strokeOpacity={0.55}
          strokeWidth={1.1}
        />
        {/* Front outer rim & recessed coin field */}
        <Ellipse cx="44" cy="45" rx="31" ry="40" fill="url(#rim)" stroke="#ffe6a3" />
        <Ellipse cx="44" cy="45" rx="26.5" ry="35" fill="url(#field)" stroke="#9a611d" strokeWidth={2} />
        <Ellipse cx="44" cy="45" rx="24.5" ry="33" fill="none" stroke="#ffdf88" strokeWidth={0.8} />

        {/* Embossed four-point star (only star on screen) */}
        <Path d={STAMP_PATH} transform="translate(2, 2.5)" fill="#995b20" />
        <Path d={STAMP_PATH} fill="url(#rim)" stroke="#ffe5a1" strokeWidth={1.1} />
        <Path d="M43 23L43 44 25 44Q40 40 43 23Z" fill="#fff5c0" />
        <Path d="M43 44L61 44Q46 47 43 65Z" fill="#c0822a" />
      </G>
    </Svg>
  );
}

function TicketBarcode({ orderId }: { orderId?: string }) {
  const bars = useMemo(() => {
    const seed = String(orderId || 'CIKKAREWARD');
    const widths = BARCODE_PATTERN.map((w, idx) => {
      const code = seed.charCodeAt(idx % seed.length) || 65;
      return idx % 6 === 0 ? ((code % 3) + 1) : w;
    });

    const gap = 1.25;
    const totalUnits = widths.reduce((sum, w, idx) => sum + w + (idx < widths.length - 1 ? gap : 0), 0);
    const targetWidth = 100;
    const unitPx = targetWidth / totalUnits;

    let xCursor = 0;
    return widths.map((w, idx) => {
      const rectWidth = Math.max(0.9, w * unitPx);
      const x = xCursor;
      xCursor += (w + gap) * unitPx;
      return { key: idx, x, width: rectWidth };
    });
  }, [orderId]);

  return (
    <Svg width={100} height={22} viewBox="0 0 100 22">
      {bars.map((bar) => (
        <Rect
          key={bar.key}
          x={bar.x}
          y={0}
          width={bar.width}
          height={22}
          fill="#EBD9FF"
          fillOpacity={0.52}
        />
      ))}
    </Svg>
  );
}

interface RollingDigitProps {
  targetDigit: number;
  cycles: number;
  durationMs: number;
  delayMs: number;
  fontSize: number;
  slotHeight: number;
  color: string;
  reduceMotion: boolean;
  replayKey: number;
}

function RollingDigit({
  targetDigit,
  cycles,
  durationMs,
  delayMs,
  fontSize,
  slotHeight,
  color,
  reduceMotion,
  replayKey,
}: RollingDigitProps) {
  const reelDigits = useMemo(() => {
    const list: number[] = [];
    for (let c = 0; c < cycles; c++) {
      for (let d = 0; d <= 9; d++) {
        list.push(d);
      }
    }
    for (let d = 0; d <= targetDigit; d++) {
      list.push(d);
    }
    return list;
  }, [targetDigit, cycles]);

  const finalOffset = -(reelDigits.length - 1) * slotHeight;
  const translateY = useState(() => new Animated.Value(reduceMotion ? finalOffset : 0))[0];

  useEffect(() => {
    translateY.stopAnimation();
    if (reduceMotion) {
      translateY.setValue(finalOffset);
      return;
    }

    translateY.setValue(0);
    const anim = Animated.timing(translateY, {
      toValue: finalOffset,
      duration: durationMs,
      delay: delayMs,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    });
    anim.start();

    return () => anim.stop();
  }, [finalOffset, durationMs, delayMs, reduceMotion, replayKey, translateY]);

  const digitWidth = Math.ceil(fontSize * 0.62);

  return (
    <View style={{ height: slotHeight, width: digitWidth, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        {reelDigits.map((digit, idx) => (
          <Text
            key={idx}
            style={[
              styles.reelGlyph,
              {
                height: slotHeight,
                lineHeight: slotHeight,
                fontSize,
                color,
              },
            ]}
          >
            {digit}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

interface CasinoRewardCounterProps {
  formattedValue: string;
  hasReward: boolean;
  fontSize: number;
  color: string;
  reduceMotion: boolean;
  replayKey: number;
}

function CasinoRewardCounter({
  formattedValue,
  hasReward,
  fontSize,
  color,
  reduceMotion,
  replayKey,
}: CasinoRewardCounterProps) {
  const slotHeight = Math.round(fontSize * 1.14);
  const chars = useMemo(() => formattedValue.split(''), [formattedValue]);
  const digitIndices = useMemo(
    () => chars.map((ch, idx) => (/[0-9]/.test(ch) ? idx : -1)).filter((idx) => idx >= 0),
    [chars]
  );

  return (
    <View style={[styles.counterRow, { height: slotHeight }]}>
      {chars.map((ch, idx) => {
        if (!/[0-9]/.test(ch)) {
          return (
            <Text
              key={`sym-${idx}`}
              style={[
                styles.reelSymbol,
                {
                  height: slotHeight,
                  lineHeight: slotHeight,
                  fontSize: ch === '₹' ? Math.round(fontSize * 0.92) : fontSize,
                  color,
                },
              ]}
            >
              {ch}
            </Text>
          );
        }

        const digitPos = digitIndices.indexOf(idx);
        const totalDigits = Math.max(1, digitIndices.length);
        const baseCycles = hasReward ? 1 : 0;
        const cycles = baseCycles + (digitPos % 3);
        const staggerRatio = totalDigits > 1 ? digitPos / (totalDigits - 1) : 0;
        const delayMs = Math.round(staggerRatio * 220);
        const durationMs = Math.round(1450 + staggerRatio * 480);

        return (
          <RollingDigit
            key={`dig-${idx}-${totalDigits}`}
            targetDigit={Number(ch)}
            cycles={Math.max(1, cycles)}
            durationMs={durationMs}
            delayMs={delayMs}
            fontSize={fontSize}
            slotHeight={slotHeight}
            color={color}
            reduceMotion={reduceMotion}
            replayKey={replayKey}
          />
        );
      })}
    </View>
  );
}

export function RewardRevealView({
  cashbackAmount,
  ciPoints,
  orderId,
  ctaLabel = 'Ok thanks',
  statusLabel = 'Payment successful',
  onContinue,
  onOpenRewardStore,
}: RewardRevealViewProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isNarrowPhone = windowWidth < 355;
  const isShortScreen = windowHeight < 680;

  const targetCashback = Math.max(0, Number(cashbackAmount) || 0);
  const targetPoints = Math.max(0, Math.round(Number(ciPoints) || 0));
  const hasAnyReward = targetCashback > 0 || targetPoints > 0;

  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [replayCount, setReplayCount] = useState(0);
  const [ticketSize, setTicketSize] = useState({ width: 0, height: 0 });

  const coinAnim = useState(() => new Animated.Value(1))[0];
  const coinSpinAnim = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => { });

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
      setReduceMotion(Boolean(enabled));
    });

    let mediaQuery: MediaQueryList | null = null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setReduceMotion(e.matches);
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduceMotion(mediaQuery.matches);
      mediaQuery.addEventListener?.('change', handleMediaChange);
    }

    return () => {
      mounted = false;
      sub?.remove?.();
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  useEffect(() => {
    coinAnim.stopAnimation();
    coinSpinAnim.stopAnimation();

    if (reduceMotion) {
      coinAnim.setValue(1);
      coinSpinAnim.setValue(1);
      return;
    }

    coinAnim.setValue(0);
    coinSpinAnim.setValue(0);

    Animated.parallel([
      Animated.timing(coinAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION_MS,
        easing: Easing.bezier(0.2, 0.75, 0.28, 1),
        useNativeDriver: true,
      }),
      Animated.timing(coinSpinAnim, {
        toValue: 1,
        duration: hasAnyReward ? ANIMATION_DURATION_MS : 1200,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start();

    return () => {
      coinAnim.stopAnimation();
      coinSpinAnim.stopAnimation();
    };
  }, [targetCashback, targetPoints, hasAnyReward, reduceMotion, replayCount, coinAnim, coinSpinAnim]);

  const handleReplay = useCallback(() => {
    if (reduceMotion) return;
    setReplayCount((c) => c + 1);
  }, [reduceMotion]);

  const handleOpenRewardStore = useCallback(() => {
    if (onOpenRewardStore) {
      onOpenRewardStore();
      return;
    }
    try {
      navigateToMainTab(router, 'rewards');
    } catch { }
  }, [onOpenRewardStore, router]);

  const handleTicketLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setTicketSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { width, height }
      );
    }
  }, []);

  const notchY = ticketSize.height > STUB_HEIGHT + 40 ? ticketSize.height - STUB_HEIGHT : 0;
  const ticketPath =
    ticketSize.width > 0 && notchY > 0
      ? buildTicketPath(ticketSize.width, ticketSize.height, notchY)
      : '';

  const coinOpacity = coinAnim.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 1, 1],
  });
  const coinTranslateY = coinAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [-10, 1, 0],
  });
  const coinRotate = coinAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: ['-16deg', '4deg', '0deg'],
  });
  // Extra 3D spin cycles when rewards > 0 (like casino reel payoff)
  const coinRotateY = coinSpinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: hasAnyReward
      ? [targetPoints >= 500 || targetCashback >= 50 ? '720deg' : '360deg', '0deg']
      : ['0deg', '0deg'],
  });
  const coinScale = coinAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.84, 1.04, 1],
  });

  const formattedCashback = formatRupees(targetCashback);
  const formattedPoints = targetPoints.toLocaleString('en-IN');

  const headingFontSize = isShortScreen
    ? 30
    : Math.min(40, Math.max(32, Math.round(windowWidth * 0.084)));

  const baseAmountSize = isNarrowPhone
    ? 38
    : isShortScreen
    ? 44
    : Math.min(52, Math.max(42, Math.round(Math.min(windowWidth, 440) * 0.12)));

  const maxChars = Math.max(formattedCashback.length, formattedPoints.length);
  const amountFontSize =
    maxChars <= 4
      ? baseAmountSize
      : Math.max(24, Math.min(baseAmountSize, Math.floor(134 / (maxChars * 0.62))));

  return (
    <View style={styles.screenRoot}>
      {/* Bright crisp porcelain-to-lavender background */}
      <LinearGradient
        colors={['#FFFFFF', '#F8F6FC', '#EFEBF9']}
        locations={[0, 0.52, 1]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="cornerRightTop" cx="100%" cy="10%" rx="88%" ry="48%">
            <Stop offset="0%" stopColor="#EDE6FA" stopOpacity="0.65" />
            <Stop offset="98%" stopColor="#EDE6FA" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="cornerLeftBottom" cx="0%" cy="85%" rx="80%" ry="46%">
            <Stop offset="0%" stopColor="#E9E2F8" stopOpacity="0.6" />
            <Stop offset="98%" stopColor="#E9E2F8" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#cornerRightTop)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#cornerLeftBottom)" />
      </Svg>

      {/* Phone-proportioned column with 18px horizontal padding */}
      <View style={[styles.phoneFrame, isNarrowPhone && styles.phoneFrameNarrow]}>
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top + 22, isShortScreen ? 26 : 42),
              paddingBottom: 18,
            },
          ]}
        >
          <View style={styles.mainStage}>
            {/* Top Status Badge */}
            <View style={styles.statusBadge}>
              <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M4.5 12.5 L9.5 17.5 L19.5 7"
                  stroke="#FFFFFF"
                  strokeWidth={2.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={styles.statusBadgeText}>{statusLabel}</Text>
            </View>

            {/* Centered Bold Heading (no exclamation mark) */}
            <Text style={[styles.heading, { fontSize: headingFontSize }]}>
              You earned rewards
            </Text>

            {/* Purple Reward Ticket */}
            <View
              style={[styles.ticketShadowWrap, { marginTop: isShortScreen ? 18 : 24 }]}
              onLayout={handleTicketLayout}
            >
              {ticketPath ? (
                <Svg
                  width={ticketSize.width}
                  height={ticketSize.height}
                  style={StyleSheet.absoluteFill}
                  pointerEvents="none"
                >
                  <Defs>
                    <SvgLinearGradient id="ticketGrad" x1="0.1" y1="0.05" x2="0.88" y2="0.92">
                      <Stop offset="0%" stopColor="#8043C1" />
                      <Stop offset="100%" stopColor="#391468" />
                    </SvgLinearGradient>
                    <ClipPath id="ticketClip">
                      <Path d={ticketPath} />
                    </ClipPath>
                  </Defs>

                  <Path d={ticketPath} fill="url(#ticketGrad)" />

                  {/* Subtle curved translucent lines matching reference ticket */}
                  <G clipPath="url(#ticketClip)">
                    {[140, 230, 320, 410].map((r, i) => (
                      <Ellipse
                        key={i}
                        cx={ticketSize.width * 1.08}
                        cy={ticketSize.height * 1.1}
                        rx={r}
                        ry={r * 0.72}
                        fill="none"
                        stroke="rgba(225, 185, 255, 0.12)"
                        strokeWidth={1.15}
                      />
                    ))}
                  </G>

                  {/* Dashed Horizontal Perforation */}
                  <Line
                    x1={NOTCH_RADIUS + 4}
                    y1={notchY}
                    x2={ticketSize.width - NOTCH_RADIUS - 4}
                    y2={notchY}
                    stroke="rgba(214, 175, 238, 0.40)"
                    strokeWidth={1.5}
                    strokeDasharray="5, 5"
                  />
                </Svg>
              ) : (
                <LinearGradient
                  colors={['#8043C1', '#391468']}
                  start={{ x: 0.1, y: 0.05 }}
                  end={{ x: 0.88, y: 0.92 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: TICKET_RADIUS }]}
                />
              )}

              {/* Upper Ticket Main Area */}
              <View style={[styles.ticketMainBody, isShortScreen && styles.ticketMainBodyShort]}>
                <Text style={styles.ticketLabel}>Reward ticket</Text>

                {/* Metallic Tilted Gold Coin at Upper Right */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.coinArt,
                    isNarrowPhone && styles.coinArtNarrow,
                    {
                      opacity: coinOpacity,
                      transform: [
                        { perspective: 320 },
                        { translateY: coinTranslateY },
                        { rotateY: coinRotateY },
                        { rotate: coinRotate },
                        { scale: coinScale },
                      ],
                    },
                  ]}
                >
                  <GoldRewardCoin />
                </Animated.View>

                {/* Two Equal Columns Separated by Translucent Line */}
                <View style={[styles.columnsRow, isShortScreen && styles.columnsRowShort]}>
                  <View style={styles.cashbackCol}>
                    <CasinoRewardCounter
                      formattedValue={formattedCashback}
                      hasReward={targetCashback > 0}
                      fontSize={amountFontSize}
                      color="#FFFAFF"
                      reduceMotion={reduceMotion}
                      replayKey={replayCount}
                    />
                    <Text style={styles.colCaption}>Cashback earned</Text>
                  </View>

                  <View style={styles.pointsCol}>
                    <CasinoRewardCounter
                      formattedValue={formattedPoints}
                      hasReward={targetPoints > 0}
                      fontSize={amountFontSize}
                      color="#FFE298"
                      reduceMotion={reduceMotion}
                      replayKey={replayCount}
                    />
                    <Text style={styles.colCaption}>CI Points earned</Text>
                  </View>
                </View>
              </View>

              {/* Narrow Stub (Left Empty, Right 100px Blended Barcode) */}
              <View style={styles.ticketStub}>
                <View />
                <TicketBarcode orderId={orderId} />
              </View>
            </View>

            {/* Centered Replay Control */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleReplay}
              style={styles.replayBtn}
              accessibilityRole="button"
              accessibilityLabel="Replay reward animation"
            >
              <Text style={styles.replayText}>↻ Replay</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Bottom-Anchored Solid Black Button + Reward store> Link */}
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: Math.max(insets.bottom + 12, 16),
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onContinue}
            style={styles.okThanksBtn}
            accessibilityRole="button"
          >
            <Text style={styles.okThanksBtnText}>{ctaLabel}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleOpenRewardStore}
            style={styles.rewardStoreLink}
            accessibilityRole="button"
          >
            <Text style={styles.rewardStoreText}>Reward store&gt;</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: 18,
  },
  phoneFrameNarrow: {
    paddingHorizontal: 14,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  mainStage: {
    width: '100%',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7D41BD',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 7,
  },
  statusBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  heading: {
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: '#22162F',
    textAlign: 'center',
    letterSpacing: -1.4,
    lineHeight: 42,
    marginTop: 14,
  },
  ticketShadowWrap: {
    width: '100%',
    borderRadius: TICKET_RADIUS,
    shadowColor: '#492078',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 10,
  },
  ticketMainBody: {
    minHeight: 185,
    paddingHorizontal: 22,
    paddingTop: 19,
    paddingBottom: 20,
    position: 'relative',
  },
  ticketMainBodyShort: {
    minHeight: 162,
    paddingTop: 16,
    paddingBottom: 16,
  },
  ticketLabel: {
    fontFamily: Platform.select({
      web: 'Arial, sans-serif',
      ios: 'Arial',
      android: 'sans-serif',
      default: 'System',
    }),
    fontSize: 14,
    fontWeight: '400',
    letterSpacing: 0,
    color: '#F3E2FF',
  },
  coinArt: {
    position: 'absolute',
    top: 8,
    right: 18,
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinArtNarrow: {
    right: 10,
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 42,
    marginBottom: 4,
  },
  columnsRowShort: {
    marginTop: 32,
  },
  cashbackCol: {
    flex: 1,
    alignItems: 'center',
    paddingRight: 12,
  },
  pointsCol: {
    flex: 1,
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(208, 175, 229, 0.42)',
    paddingLeft: 12,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelGlyph: {
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  reelSymbol: {
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    marginRight: 1,
  },
  colCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    fontWeight: '400',
    color: '#F4E8FF',
    marginTop: 6,
    textAlign: 'center',
  },
  ticketStub: {
    height: STUB_HEIGHT,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  replayBtn: {
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replayText: {
    fontFamily: Platform.select({
      web: 'Arial, sans-serif',
      ios: 'Arial',
      android: 'sans-serif',
      default: 'System',
    }),
    fontSize: 14,
    fontWeight: '600',
    color: '#2D1D3B',
  },
  bottomBar: {
    width: '100%',
    paddingTop: 10,
  },
  okThanksBtn: {
    width: '100%',
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
  },
  okThanksBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  rewardStoreLink: {
    alignSelf: 'center',
    marginTop: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  rewardStoreText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: '#4B4B52',
  },
});
