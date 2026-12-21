import React, { forwardRef, useImperativeHandle, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { navigateToMainTab } from '../../utils/mainNavigation';

export interface Reward3DParams {
  cashbackAmount?: number;
  ciPointsAmount?: number;
  hasCashback?: boolean;
  billTitle?: string;
  subtitleCashback?: string;
  subtitleCiPoints?: string;
}

export interface Reward3DCanvasProps extends Reward3DParams {
  onExploreStore?: (data: { cashback: number; ciPoints: number }) => void;
  onClose?: () => void;
  onStageChange?: (data: { stage: number; name: string }) => void;
}

export interface Reward3DCanvasRef {
  reload: () => void;
}


export const Reward3DCanvas = forwardRef<Reward3DCanvasRef, Reward3DCanvasProps>(
  (
    {
      cashbackAmount,
      ciPointsAmount,
      hasCashback: explicitHasCashback,
      billTitle = 'HDFC Bank Bill Payment',
      subtitleCashback,
      subtitleCiPoints,
      onExploreStore,
      onClose,
      onStageChange,
    },
    ref
  ) => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width: winWidth } = useWindowDimensions();
    const CONTENT_MAX_WIDTH = Math.min(winWidth || 390, 420);

    const numericCashback = cashbackAmount !== undefined ? Number(cashbackAmount) : 0;
    const numericCiPoints = ciPointsAmount !== undefined ? Number(ciPointsAmount) : 0;

    const showCashback =
      explicitHasCashback !== undefined
        ? Boolean(explicitHasCashback)
        : numericCashback > 0;

    const formattedCashback = numericCashback.toLocaleString('en-IN');
    const formattedCiPoints = numericCiPoints.toLocaleString('en-IN');

    const displaySubtitleCashback =
      subtitleCashback || `Instant Cash Credit for ${billTitle}`;
    const displaySubtitleCiPoints =
      subtitleCiPoints || `Rewards Credited for ${billTitle}`;

    // Expose backward-compatible imperative handle
    useImperativeHandle(ref, () => ({
      reload: () => {},
    }));

    // Trigger stage change for listeners expecting completion
    useEffect(() => {
      onStageChange?.({ stage: 3, name: 'summary' });
    }, [onStageChange]);

    const handleExplorePress = () => {
      const rewardData = {
        cashback: numericCashback,
        ciPoints: numericCiPoints,
      };

      // 1. Trigger screen callback if provided
      if (onExploreStore) {
        try {
          onExploreStore(rewardData);
        } catch (e) {
          console.warn('[Reward3DCanvas] onExploreStore error:', e);
        }
      }

      // 2. Guaranteed direct fallback navigation to Rewards Store
      try {
        navigateToMainTab(router, 'rewards', {
          unlockedCashback: numericCashback,
          unlockedCiPoints: numericCiPoints,
          source: 'cikka-pay-reward',
        });
      } catch {
        try {
          router.replace('/(main)/(tabs)/rewards' as any);
        } catch {}
      }
    };

    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#050408" />

        {/* Ambient background glow blooms */}
        <View style={styles.bloomPurple} pointerEvents="none" />
        <View style={styles.bloomGold} pointerEvents="none" />

        {/* Center Container: Rewards Display */}
        <View style={styles.centerWrapper} pointerEvents="box-none">
          <View style={[styles.contentCard, { maxWidth: CONTENT_MAX_WIDTH }]} pointerEvents="box-none">
            {/* 1. CASHBACK SECTION */}
            {showCashback && (
              <View style={styles.rewardSection}>
                <View style={styles.badgeCashback}>
                  <View style={styles.dotPurple} />
                  <Text style={styles.badgeTextCashback}>CASHBACK UNLOCKED</Text>
                </View>

                <Text style={styles.amountTextCashback}>₹{formattedCashback}</Text>
                <Text style={styles.labelTextCashback}>CASHBACK OFFER</Text>
                <Text style={styles.subtitleText}>{displaySubtitleCashback}</Text>
              </View>
            )}

            {/* Luminous Divider when both are present */}
            {showCashback && (
              <LinearGradient
                colors={['transparent', 'rgba(255, 255, 255, 0.22)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.divider}
              />
            )}

            {/* 2. CI POINTS SECTION */}
            <View style={styles.rewardSection}>
              <View style={styles.badgeCiPoints}>
                <View style={styles.dotGold} />
                <Text style={styles.badgeTextCiPoints}>CI POINTS UNLOCKED</Text>
              </View>

              <Text style={styles.amountTextCiPoints}>+{formattedCiPoints}</Text>
              <Text style={styles.labelTextCiPoints}>CI POINTS OFFERED</Text>
              <Text style={styles.subtitleText}>{displaySubtitleCiPoints}</Text>
            </View>
          </View>
        </View>

        {/* Bottom CTA Action Bar */}
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: Math.max(insets.bottom, 24),
              maxWidth: CONTENT_MAX_WIDTH + 32,
            },
          ]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={styles.exploreButton}
            onPress={handleExplorePress}
            activeOpacity={0.75}
            hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
            accessibilityRole="button"
            accessibilityLabel="Explore Rewards Store"
          >
            <Text style={styles.exploreButtonText}>Explore Rewards Store</Text>
            <ArrowRight size={18} color="#050408" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);

Reward3DCanvas.displayName = 'Reward3DCanvas';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#050408',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  bloomPurple: {
    position: 'absolute',
    top: '12%',
    alignSelf: 'center',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(147, 51, 234, 0.08)',
    ...(Platform.OS === 'web'
      ? { filter: 'blur(70px)' }
      : {}),
  },
  bloomGold: {
    position: 'absolute',
    bottom: '22%',
    alignSelf: 'center',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(245, 158, 11, 0.07)',
    ...(Platform.OS === 'web'
      ? { filter: 'blur(75px)' }
      : {}),
  },
  centerWrapper: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
  },
  contentCard: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardSection: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 10,
  },
  badgeCashback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.3)',
    marginBottom: 8,
  },
  dotPurple: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#c084fc',
  },
  badgeTextCashback: {
    color: '#d8b4fe',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  amountTextCashback: {
    fontSize: 54,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1.8,
    lineHeight: 60,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(168, 85, 247, 0.45)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 18,
  },
  labelTextCashback: {
    fontSize: 11.5,
    fontWeight: '800',
    color: 'rgba(233, 213, 255, 0.9)',
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  divider: {
    width: '60%',
    height: 1,
    marginVertical: 14,
  },
  badgeCiPoints: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(254, 240, 138, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(252, 211, 77, 0.36)',
    marginBottom: 8,
  },
  dotGold: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fbbf24',
  },
  badgeTextCiPoints: {
    color: '#fef08a',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  amountTextCiPoints: {
    fontSize: 54,
    fontWeight: '900',
    color: '#fde047',
    letterSpacing: -1.8,
    lineHeight: 60,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(245, 158, 11, 0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 18,
  },
  labelTextCiPoints: {
    fontSize: 11.5,
    fontWeight: '800',
    color: 'rgba(253, 224, 71, 0.95)',
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  subtitleText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.65)',
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 290,
  },
  bottomBar: {
    width: '100%',
    paddingHorizontal: 20,
    alignItems: 'center',
    zIndex: 999,
    elevation: 20,
  },
  exploreButton: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 8,
    zIndex: 1000,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  exploreButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#050408',
    letterSpacing: 0.3,
  },
});
