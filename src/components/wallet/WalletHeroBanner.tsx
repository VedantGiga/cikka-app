import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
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
  formattedBalance: string;
  accountLast4?: string;
  scale?: number;
  onBack: () => void;
  onHelp: () => void;
  onSwitchMode: (mode: WalletMode) => void;
  onWithdraw: () => void;
}

export const WalletHeroBanner = React.memo(function WalletHeroBanner({
  topInset,
  mode,
  modeProgress,
  formattedBalance,
  accountLast4 = '4821',
  scale = 1,
  onBack,
  onHelp,
  onSwitchMode,
  onWithdraw,
}: WalletHeroBannerProps) {
  const floatY = useSharedValue(0);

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

  const cashbackBgStyle = useAnimatedStyle(() => ({
    opacity: modeProgress.value,
  }));

  const sliderStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: modeProgress.value * 122 }],
  }));

  const pointsRenderStyle = useAnimatedStyle(() => ({
    opacity: 1 - modeProgress.value,
    transform: [
      { translateY: floatY.value },
      { scale: interpolate(modeProgress.value, [0, 0.5, 1], [1, 0.92, 0.88]) },
      { rotate: `${interpolate(modeProgress.value, [0, 1], [0, 12])}deg` },
    ],
  }));

  const cashbackRenderStyle = useAnimatedStyle(() => ({
    opacity: modeProgress.value,
    transform: [
      { translateY: floatY.value },
      { scale: interpolate(modeProgress.value, [0, 0.5, 1], [0.88, 0.94, 1]) },
      { rotate: `${interpolate(modeProgress.value, [0, 1], [-10, 0])}deg` },
    ],
  }));

  const isCashback = mode === 'cashback';

  return (
    <View style={[styles.hero, { paddingTop: topInset + 10 }]}>
      {/* CI Points Hero Gradient (exact 122deg + radial glows) */}
      <LinearGradient
        colors={['#040307', '#0b0712', '#261142', '#521b60']}
        locations={[0, 0.42, 0.74, 1]}
        start={{ x: 0, y: 0.08 }}
        end={{ x: 1, y: 0.72 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
        <Defs>
          <RadialGradient id="walletPinkGlow" cx="98%" cy="4%" r="54%">
            <Stop offset="0%" stopColor="#eb4498" stopOpacity="0.48" />
            <Stop offset="50%" stopColor="#80208a" stopOpacity="0.24" />
            <Stop offset="100%" stopColor="#80208a" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="walletPurpleOrb" cx="80%" cy="60%" r="48%">
            <Stop offset="0%" stopColor="#a855f7" stopOpacity="0.34" />
            <Stop offset="58%" stopColor="#6d28d9" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#walletPinkGlow)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#walletPurpleOrb)" />
      </Svg>

      {/* Cashback Emerald Gradient Overlay */}
      <Animated.View style={[StyleSheet.absoluteFill, cashbackBgStyle]} pointerEvents="none">
        <LinearGradient
          colors={['#030405', '#07090b', '#0c1a17', '#144435']}
          locations={[0, 0.42, 0.74, 1]}
          start={{ x: 0, y: 0.08 }}
          end={{ x: 1, y: 0.72 }}
          style={StyleSheet.absoluteFill}
        />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="walletEmeraldGlow" cx="96%" cy="6%" r="54%">
              <Stop offset="0%" stopColor="#10b981" stopOpacity="0.36" />
              <Stop offset="54%" stopColor="#0d5a46" stopOpacity="0.20" />
              <Stop offset="100%" stopColor="#0d5a46" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#walletEmeraldGlow)" />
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
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Polyline points="15 18 9 12 15 6" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>

        <Text style={[styles.navTitle, scale !== 1 && { fontSize: Math.round(17.5 * scale) }]}>
          Rewards Wallet
        </Text>

        <Pressable
          onPress={onHelp}
          hitSlop={10}
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressedFade]}
          accessibilityRole="button"
          accessibilityLabel="Help"
        >
          <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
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

      {/* Balance + CTAs (Left) & 3D Stage (Right) */}
      <View style={styles.bodyRow}>
        <View style={styles.heroBody}>
          <Text style={styles.heroLabel}>
            {isCashback ? 'Available Cashback' : 'Available CI Points'}
          </Text>
          <Text
            style={[styles.heroValue, scale !== 1 && { fontSize: Math.round(38 * scale), lineHeight: Math.round(42 * scale) }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formattedBalance}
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
              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                <Line x1="5" y1="12" x2="19" y2="12" stroke="#111218" strokeWidth={2.4} strokeLinecap="round" />
                <Polyline points="13 6 19 12 13 18" stroke="#111218" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Pressable>
          </View>
        </View>

        {/* Morphing 3D Stage (screen-blend assets matching 2.html) */}
        <View style={styles.stage3D} pointerEvents="none">
          <Animated.View style={[styles.renderWrap, pointsRenderStyle]}>
            <Image source={CI_TOKEN_IMG} style={styles.renderImg} contentFit="contain" cachePolicy="memory-disk" />
          </Animated.View>
          <Animated.View style={[styles.renderWrap, cashbackRenderStyle]}>
            <Image source={CASHBACK_VAULT_IMG} style={styles.renderImg} contentFit="contain" cachePolicy="memory-disk" />
          </Animated.View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  hero: {
    minHeight: 418,
    paddingHorizontal: 20,
    paddingBottom: 68,
    position: 'relative',
    overflow: 'hidden',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17.5,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: '#ffffff',
  },
  toggleWrap: {
    marginTop: 26,
    marginBottom: 34,
    alignItems: 'flex-start',
  },
  togglePill: {
    width: 248,
    height: 44,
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
    height: 34,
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
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  toggleTextActive: {
    color: '#111218',
  },
  bodyRow: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    position: 'relative',
  },
  heroBody: {
    maxWidth: '72%',
    paddingBottom: 4,
    zIndex: 3,
  },
  heroLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 0.1,
  },
  heroValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -1.4,
    lineHeight: 42,
    color: '#ffffff',
    marginTop: 6,
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.48)',
    marginBottom: 18,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 5,
  },
  heroCtaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    fontWeight: '600',
    color: '#111218',
  },
  stage3D: {
    position: 'absolute',
    right: -22,
    bottom: -10,
    width: 236,
    height: 236,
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

