import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Polyline } from 'react-native-svg';
import type { WalletMode } from './WalletHeroBanner';

export interface WalletTxRowData {
  id: string;
  title: string;
  meta: string;
  signedAmount: string;
  isIncoming: boolean;
}

export interface WalletRecentHistoryProps {
  mode: WalletMode;
  totalCount: number;
  rows: WalletTxRowData[];
  onPressSeeAll: () => void;
}

export const WalletRecentHistory = React.memo(function WalletRecentHistory({
  mode,
  totalCount,
  rows,
  onPressSeeAll,
}: WalletRecentHistoryProps) {
  const accent = mode === 'cashback' ? '#0f8a5f' : '#4e50e3';
  const swapOpacity = useSharedValue(1);
  const swapY = useSharedValue(0);
  const prevModeRef = useRef(mode);

  useEffect(() => {
    if (prevModeRef.current === mode) return;
    prevModeRef.current = mode;
    swapOpacity.value = withSequence(
      withTiming(0.35, { duration: 110, easing: Easing.out(Easing.ease) }),
      withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) })
    );
    swapY.value = withSequence(
      withTiming(4, { duration: 110, easing: Easing.out(Easing.ease) }),
      withTiming(0, { duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1) })
    );
  }, [mode, swapOpacity, swapY]);

  const cardSwapStyle = useAnimatedStyle(() => ({
    opacity: swapOpacity.value,
    transform: [{ translateY: swapY.value }],
  }));

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {mode === 'cashback' ? 'Cashback history' : 'CI Points history'}
        </Text>

        <Pressable
          onPress={onPressSeeAll}
          hitSlop={8}
          style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressedFade]}
          accessibilityRole="button"
          accessibilityLabel="See all history"
        >
          <Text style={[styles.seeAllText, { color: accent }]}>See all</Text>
          <View style={[styles.countBadge, { backgroundColor: accent }]}>
            <Text style={styles.countText}>{Math.min(20, totalCount)}</Text>
          </View>
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
            <Polyline points="9 18 15 12 9 6" stroke={accent} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
      </View>

      <Animated.View style={[styles.card, cardSwapStyle]}>
        {rows.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>
              {mode === 'cashback'
                ? 'No cashback activity yet. Pay bills or shop to earn cashback.'
                : 'No CI Points activity yet. Pay bills or shop to earn CI Points.'}
            </Text>
          </View>
        ) : (
          rows.map((tx, idx) => (
            <View key={tx.id} style={[styles.txRow, idx === rows.length - 1 && styles.txRowLast]}>
              <View style={styles.txLeft}>
                <View style={[styles.txIcon, tx.isIncoming ? styles.txIconIn : styles.txIconOut]}>
                  {tx.isIncoming ? (
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                      <Line x1="17" y1="7" x2="7" y2="17" stroke="#15803d" strokeWidth={2.4} strokeLinecap="round" />
                      <Polyline points="17 17 7 17 7 7" stroke="#15803d" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : (
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                      <Line x1="7" y1="17" x2="17" y2="7" stroke="#16161d" strokeWidth={2.4} strokeLinecap="round" />
                      <Polyline points="7 7 17 7 17 17" stroke="#16161d" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  )}
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txMeta} numberOfLines={1}>
                    {tx.meta}
                  </Text>
                </View>
              </View>
              <Text style={[styles.txAmount, tx.isIncoming ? styles.txAmountIn : styles.txAmountOut]}>
                {tx.signedAmount}
              </Text>
            </View>
          ))
        )}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  title: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#16161d',
    letterSpacing: -0.2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  seeAllText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    fontWeight: '600',
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#ececf0',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  emptyWrap: {
    paddingVertical: 28,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#848899',
    textAlign: 'center',
    lineHeight: 19,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f4',
  },
  txRowLast: {
    borderBottomWidth: 0,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txIconIn: {
    backgroundColor: '#ecf7f0',
  },
  txIconOut: {
    backgroundColor: '#f1f1f4',
  },
  txInfo: {
    flex: 1,
    minWidth: 0,
  },
  txTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    fontWeight: '600',
    color: '#141620',
    letterSpacing: -0.15,
  },
  txMeta: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    fontWeight: '500',
    color: '#848899',
    marginTop: 2,
  },
  txAmount: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  txAmountIn: {
    color: '#15803d',
  },
  txAmountOut: {
    color: '#16161d',
  },
  pressedFade: {
    opacity: 0.72,
  },
});

