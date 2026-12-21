import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, Path, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';

const CI_TOKEN_IMG = require('../../../assets/images/wallet/ci-token-obsidian.png');
const CASHBACK_VAULT_IMG = require('../../../assets/images/wallet/cashback-vault-obsidian.png');

export type WalletMode = 'points' | 'cashback';

export interface WalletHeroBannerProps {
  topInset: number;
  mode: WalletMode;
  modeProgress: SharedValue<number>; // 0 = points, 1 = cashback
  numericBalance: number;
  formattedBalance: string;
  accountLast4?: string;
  scale?: number;
  onBack: () => void;
  onHelp: () => void;
  onSwitchMode: (mode: WalletMode) => void;
  onWithdraw: () => void;
}

const SLIDER_TRAVEL = 120; // 248 total - 2 border - 8 padding - 118 thumb

function formatAnimatedAmount(val: number, mode: WalletMode): string {
  if (mode === 'cashback') {
    const rounded = Math.round(val * 100) / 100;
    return `₹${rounded.toLocaleString('en-IN', { maximumFractionDigits: Number.isInteger(rounded) ? 0 : 2 })}`;
  }
  return Math.round(val).toLocaleString('en-IN');
}

export const WalletHeroBanner = React.memo(function WalletHeroBanner({
  topInset,
  mode,
  modeProgress,
  numericBalance,
  formattedBalance,
  accountLast4 = '4821',
  scale = 1,
  onBack,
  onHelp,
  onSwitchMode,
  onWithdraw,
}: WalletHeroBannerProps) {
  const floatY = useSharedValue(0);
  const [displayBalance, setDisplayBalance] = useState(formattedBalance);
  const prevValRef = useRef<number>(numericBalance);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [floatY]);

  // Smooth rolling balance animation (380ms cubic ease-out)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevValRef.current = numericBalance;
      setDisplayBalance(formattedBalance);
      return;
    }

    const startVal = prevValRef.current;
    const targetVal = numericBalance;
    if (Math.abs(targetVal - startVal) < 0.005) {
      setDisplayBalance(formattedBalance);
      return;
    }

    const duration = 380;
    const startTime = Date.now();
    let rafId = 0;

    const step = () => {
      const progress = Math.min((Date.now() - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (targetVal - startVal) * eased;
      if (progress < 1) {
        setDisplayBalance(formatAnimatedAmount(current, mode));
        rafId = requestAnimationFrame(step);
      } else {
        prevValRef.current = targetVal;
        setDisplayBalance(formattedBalance);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevValRef.current = targetVal;
    };
  }, [numericBalance, formattedBalance, mode]);

  const cashbackBgStyle = useAnimatedStyle(() => ({
    opacity: modeProgress.value,
  }));

  const sliderStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: modeProgress.value * SLIDER_TRAVEL }],
  }));

  const pointsRenderStyle = useAnimatedStyle(() => ({
    opacity: 1 - modeProgress.value,
    transform: [
      { translateY: floatY.value },
      { scale: interpolate(modeProgress.value, [0, 0.5, 1], [1, 0.94, 0.9]) },
      { rotate: `${interpolate(modeProgress.value, [0, 1], [0, 10])}deg` },
    ],
  }));

  const cashbackRenderStyle = useAnimatedStyle(() => ({
    opacity: modeProgress.value,
    transform: [
      { translateY: floatY.value },
      { scale: interpolate(modeProgress.value, [0, 0.5, 1], [0.9, 0.95, 1]) },
      { rotate: `${interpolate(modeProgress.value, [0, 1], [-8, 0])}deg` },
    ],
  }));

  const isCashback = mode === 'cashback';
  const heroPaddingTop = topInset > 0 ? topInset + 4 : 24;

  return (
    <View style={[styles.hero, { paddingTop: heroPaddingTop }]}>
      {/* CI Points Hero Gradient — exact obsidian-to-plum tones from reference */}
      <LinearGradient
        colors={['#06030a', '#0c0614', '#220d31', '#3b144b']}
        locations={[0, 0.38, 0.72, 1]}
        start={{ x: 0.05, y: 0.12 }}
        end={{ x: 0.98, y: 0.78 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
        <Defs>
          <RadialGradient id="walletPlumTopGlow" cx="95%" cy="10%" r="58%">
            <Stop offset="0%" stopColor="#8a2a6b" stopOpacity="0.62" />
            <Stop offset="48%" stopColor="#4c164d" stopOpacity="0.32" />
            <Stop offset="100%" stopColor="#1c0a22" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="walletVioletBottomGlow" cx="88%" cy="84%" r="56%">
            <Stop offset="0%" stopColor="#65207e" stopOpacity="0.54" />
            <Stop offset="52%" stopColor="#32114a" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#08050e" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#walletPlumTopGlow)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#walletVioletBottomGlow)" />
      </Svg>

      {/* Cashback Emerald Gradient Overlay (same calm obsidian structure) */}
      <Animated.View style={[StyleSheet.absoluteFill, cashbackBgStyle]} pointerEvents="none">
        <LinearGradient
          colors={['#030505', '#060c0b', '#0d221d', '#123a2e']}
          locations={[0, 0.38, 0.72, 1]}
          start={{ x: 0.05, y: 0.12 }}
          end={{ x: 0.98, y: 0.78 }}
          style={StyleSheet.absoluteFill}
        />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="walletEmeraldTopGlow" cx="95%" cy="10%" r="58%">
              <Stop offset="0%" stopColor="#10b981" stopOpacity="0.36" />
              <Stop offset="50%" stopColor="#0c4c3a" stopOpacity="0.20" />
              <Stop offset="100%" stopColor="#071512" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="walletEmeraldBottomGlow" cx="88%" cy="84%" r="56%">
              <Stop offset="0%" stopColor="#0f766e" stopOpacity="0.34" />
              <Stop offset="52%" stopColor="#0b3b31" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#030505" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#walletEmeraldTopGlow)" />
          <Rect x="0" y="0" width="100" height="100" fill="url(#walletEmeraldBottomGlow)" />
        </Svg>
      </Animated.View>

      {/* Top Navigation Row */}
      <View style={styles.navRow}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressedFade]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
            <Polyline points="15 18 9 12 15 6" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>

        <Text style={[styles.navTitle, scale !== 1 && { fontSize: Math.round(17 * scale) }]}>
          Rewards Wallet
        </Text>

        <Pressable
          onPress={onHelp}
          hitSlop={10}
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressedFade]}
          accessibilityRole="button"
          accessibilityLabel="Help"
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="9" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.3" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Line x1="12" y1="17" x2="12" y2="17.01" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Pressable>
      </View>

      {/* Sliding CI Points / Cashback Selector */}
      <View style={styles.toggleWrap}>
        <View style={styles.togglePill}>
          <Animated.View style={[styles.toggleSlider, sliderStyle]} />
          <Pressable
            onPress={() => onSwitchMode('points')}
            style={styles.toggleBtn}
            accessibilityRole="tab"
            accessibilityState={{ selected: !isCashback }}
          >
            <Text style={[styles.toggleText, !isCashback && styles.toggleTextActive]}>CI Points</Text>
          </Pressable>
          <Pressable
            onPress={() => onSwitchMode('cashback')}
            style={styles.toggleBtn}
            accessibilityRole="tab"
            accessibilityState={{ selected: isCashback }}
          >
            <Text style={[styles.toggleText, isCashback && styles.toggleTextActive]}>Cashback</Text>
          </Pressable>
        </View>
      </View>

      {/* Balance + Actions */}
      <View style={styles.heroBody}>
        <Text style={styles.heroLabel}>
          {isCashback ? 'Available Cashback' : 'Available CI Points'}
        </Text>
        <Text
          style={[styles.heroValue, scale !== 1 && { fontSize: Math.round(44 * scale), lineHeight: Math.round(48 * scale) }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {displayBalance}
        </Text>
        <Text style={styles.heroSub}>Settles to Main A/C •••• {accountLast4}</Text>

        <View style={styles.heroActions}>
          <Pressable
            onPress={onWithdraw}
            style={({ pressed }) => [styles.heroCta, pressed && styles.pressedScale]}
            accessibilityRole="button"
            accessibilityLabel="Withdraw"
          >
            <Text style={styles.heroCtaText}>Withdraw</Text>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <Line x1="5" y1="12" x2="19" y2="12" stroke="#111218" strokeWidth={2.4} strokeLinecap="round" />
              <Polyline points="13 6 19 12 13 18" stroke="#111218" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        </View>
      </View>

      {/* Restored floating 3D CI token / Cashback vault stage on the right */}
      <View style={styles.stage3D} pointerEvents="none">
        <Animated.View style={[styles.renderWrap, pointsRenderStyle]}>
          <Image source={CI_TOKEN_IMG} style={styles.renderImg} contentFit="contain" cachePolicy="memory-disk" />
        </Animated.View>
        <Animated.View style={[styles.renderWrap, cashbackRenderStyle]}>
          <Image source={CASHBACK_VAULT_IMG} style={styles.renderImg} contentFit="contain" cachePolicy="memory-disk" />
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 68, // 28px hidden under curved sheet = 40px crisp visible gap below buttons
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'column',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  navBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.25,
    color: '#ffffff',
  },
  toggleWrap: {
    marginTop: 22,
    marginBottom: 26,
    alignItems: 'flex-start',
    zIndex: 3,
  },
  togglePill: {
    width: 248,
    height: 46,
    borderRadius: 999,
    padding: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    position: 'relative',
  },
  toggleSlider: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 118,
    height: 36,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  toggleBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  toggleText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.62)',
  },
  toggleTextActive: {
    color: '#111218',
  },
  heroBody: {
    width: '100%',
    zIndex: 3,
  },
  heroLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.64)',
    letterSpacing: 0.1,
  },
  heroValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1.6,
    lineHeight: 48,
    color: '#ffffff',
    marginTop: 6,
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.52)',
    marginBottom: 22,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 42,
    backgroundColor: '#ffffff',
    paddingHorizontal: 22,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 5,
  },
  heroCtaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111218',
  },
  stage3D: {
    position: 'absolute',
    right: -20,
    bottom: 52,
    width: 212,
    height: 212,
    zIndex: 2,
  },
  renderWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  renderImg: {
    width: '100%',
    height: '100%',
  },
  pressedFade: {
    opacity: 0.78,
  },
  pressedScale: {
    transform: [{ scale: 0.96 }],
  },
});

