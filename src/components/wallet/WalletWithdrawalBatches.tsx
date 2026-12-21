import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { WalletMode } from './WalletHeroBanner';

export interface WithdrawalBatchItem {
  id: string;
  amountFormatted: string;
  date: string;
  account: string;
}

export interface WalletWithdrawalBatchesProps {
  mode: WalletMode;
  totalFormatted: string;
  unitLabel: string;
  tierName: string;
  progressPct: number;
  remainingFormatted: string;
  accountLast4?: string;
  batches: WithdrawalBatchItem[];
}

export const WalletWithdrawalBatches = React.memo(function WalletWithdrawalBatches({
  mode,
  totalFormatted,
  unitLabel,
  tierName,
  progressPct,
  remainingFormatted,
  accountLast4 = '4821',
  batches,
}: WalletWithdrawalBatchesProps) {
  const isCashback = mode === 'cashback';
  const accent = isCashback ? '#0f8a5f' : '#4e50e3';
  const accentSoft = isCashback ? '#e8f6ef' : '#eeeeff';
  const glowColor = isCashback ? '#10b981' : '#a855f7';
  const clampedPct = Math.max(0, Math.min(100, progressPct));
  const animatedPct = useSharedValue(clampedPct);

  useEffect(() => {
    animatedPct.value = withTiming(clampedPct, {
      duration: 550,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
  }, [clampedPct, animatedPct]);

  const progressFillStyle = useAnimatedStyle(() => ({
    width: `${animatedPct.value}%`,
  }));

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Withdrawal batches</Text>
        <Text style={[styles.countLink, { color: accent }]}>
          {batches.length} {batches.length === 1 ? 'payout' : 'payouts'}
        </Text>
      </View>

      {/* Obsidian Summary Card */}
      <View style={styles.summaryCard}>
        <LinearGradient
          colors={['#121216', '#0b0b0e']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <RadialGradient id="batchCornerGlow" cx="100%" cy="0%" r="55%">
              <Stop offset="0%" stopColor={glowColor} stopOpacity="0.30" />
              <Stop offset="100%" stopColor={glowColor} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#batchCornerGlow)" />
        </Svg>

        <View style={styles.sumTop}>
          <Text style={styles.sumLabel}>
            {isCashback ? 'Total Cashback withdrawn' : 'Total CI Points withdrawn'}
          </Text>
          <View style={styles.tierPill}>
            <Text style={styles.tierText}>{tierName}</Text>
          </View>
        </View>

        <View style={styles.sumValRow}>
          <Text style={styles.sumVal}>{totalFormatted}</Text>
          <Text style={styles.sumUnit}>{unitLabel}</Text>
        </View>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressFillStyle]} />
        </View>

        <View style={styles.progressMeta}>
          <Text style={styles.metaText}>Direct to Main A/C •••• {accountLast4}</Text>
          <Text style={styles.metaText}>{remainingFormatted}</Text>
        </View>
      </View>

      {/* Horizontal Scrollable Batch Cards */}
      {batches.length === 0 ? (
        <View style={styles.emptyBatch}>
          <Text style={styles.emptyBatchText}>
            No withdrawal payouts yet. Withdraw to Main Account to see your batches here.
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.batchesRow}
        >
          {batches.map((b) => (
            <View key={b.id} style={styles.batchCard}>
              <View style={styles.batchHead}>
                <View style={[styles.batchTag, { backgroundColor: accentSoft }]}>
                  <View style={[styles.batchDot, { backgroundColor: accent }]} />
                  <Text style={[styles.batchTagText, { color: accent }]}>{b.id}</Text>
                </View>
                <View style={styles.settledPill}>
                  <Text style={styles.settledText}>Settled</Text>
                </View>
              </View>

              <Text style={styles.batchAmount}>{b.amountFormatted}</Text>

              <View style={styles.batchFoot}>
                <Text style={styles.batchFootText}>{b.date}</Text>
                <Text style={styles.batchFootText}>{b.account}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  title: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#16161d',
    letterSpacing: -0.2,
  },
  countLink: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    fontWeight: '600',
  },
  summaryCard: {
    marginHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 16,
    paddingHorizontal: 18,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 5,
  },
  sumTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sumLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  tierPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  tierText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    fontWeight: '600',
    color: '#ffffff',
  },
  sumValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  sumVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  sumUnit: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.78)',
    marginLeft: 6,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
    marginBottom: 7,
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#ffffff',
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.55)',
  },
  emptyBatch: {
    marginHorizontal: 16,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ececf0',
    padding: 18,
  },
  emptyBatchText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#828696',
    textAlign: 'center',
  },
  batchesRow: {
    paddingHorizontal: 16,
    gap: 11,
    paddingBottom: 6,
  },
  batchCard: {
    minWidth: 196,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ececf0',
    paddingTop: 15,
    paddingHorizontal: 15,
    paddingBottom: 14,
    gap: 10,
  },
  batchHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  batchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingVertical: 4,
    paddingLeft: 6,
    paddingRight: 10,
  },
  batchDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  batchTagText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    fontWeight: '700',
  },
  settledPill: {
    backgroundColor: '#ecf7f0',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  settledText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    fontWeight: '600',
    color: '#15803d',
  },
  batchAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: '#16161d',
    fontVariant: ['tabular-nums'],
  },
  batchFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  batchFootText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    fontWeight: '500',
    color: '#828696',
  },
});

