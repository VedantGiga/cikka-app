import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { getRewardsConfig } from '@/services/rewardsConfig';

/**
 * "25% more rewards" tag for Mall product images. The number is the real, dashboard-managed Mall reward rate
 * (never a made-up discount). Normal products show nothing; call it for special-seller / colourful-zone products.
 */
export function rewardRateLabel(): string | null {
  const cfg = getRewardsConfig();
  if (!cfg.mall.enabled) return null;
  const rate = cfg.mall.rewardRatePercent.special;
  if (!(rate > 0)) return null;
  return `${Number(rate.toFixed(1))}% more rewards`;
}

export default React.memo(function RewardRatePill({ compact = false }: { compact?: boolean }) {
  const label = rewardRateLabel();
  if (!label) return null;
  return (
    <View style={[styles.pill, compact && styles.pillCompact]} pointerEvents="none">
      <Svg width={compact ? 10 : 11} height={compact ? 10 : 11} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="8" width="18" height="4" rx="1" stroke="#7C3AED" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" stroke="#7C3AED" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" stroke="#7C3AED" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Text style={[styles.text, compact && styles.textCompact]} numberOfLines={1}>{label}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.96)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    zIndex: 10,
    shadowColor: '#1a1030',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pillCompact: { paddingHorizontal: 7, paddingVertical: 3 },
  text: { fontSize: 10.5, fontWeight: '700', color: '#5B21B6', letterSpacing: 0.1 },
  textCompact: { fontSize: 10 },
});
