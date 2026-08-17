import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface RewardCartScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCartScreen({ onNavigate, onBack, data }: RewardCartScreenProps) {
  const [removed, setRemoved] = useState(false);

  const item = data?.item || {
    title: 'Sony Headphones',
    pts: '2,499 pts',
    ptsNum: 2499,
  };

  const ptsText = removed ? '0 pts' : (item.pts || '2,499 pts');

  return (
    <View style={styles.container}>
      <LinearGradient colors={['rgba(124,58,237,0.15)', '#050507', '#050507']} style={StyleSheet.absoluteFill} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>C-Cart</Text>
        <View style={styles.rewardsOnlyBadge}>
          <Text style={styles.rewardsOnlyText}>Rewards Only</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Card 1: Available CI Points Balance ── */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceIconWrap}>
            <CikkaIcon name="Sparkles" color="#A78BFA" size={24} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.balanceLabel}>AVAILABLE CI POINTS</Text>
            <Text style={styles.balanceVal}>8,204 pts</Text>
          </View>
        </View>

        {/* ── Card 2: Cart Item Row ── */}
        {!removed ? (
          <View style={styles.itemCard}>
            <View style={styles.itemIconSquare}>
              <CikkaIcon name="Gift" color="rgba(255,255,255,0.4)" size={24} />
            </View>
            <View style={styles.itemPtsWrap}>
              <CikkaIcon name="Sparkles" color="#A78BFA" size={15} />
              <Text style={styles.itemPtsText}>{ptsText}</Text>
            </View>
            <TouchableOpacity onPress={() => setRemoved(true)} style={styles.closeBtn} activeOpacity={0.7}>
              <CikkaIcon name="X" color="rgba(255,255,255,0.4)" size={18} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.itemCard, { justifyContent: 'center' }]}>
            <Text style={styles.emptyCartText}>Cart is empty</Text>
          </View>
        )}

        {/* ── Card 3: Summary Card ── */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total CI Points</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CikkaIcon name="Sparkles" color="#A78BFA" size={14} />
              <Text style={styles.summaryPts}>{ptsText}</Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Payment</Text>
            <Text style={styles.summaryFree}>FREE</Text>
          </View>
        </View>
      </ScrollView>

      {/* ── Bottom Sticky CTA ── */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.redeemBtn}
          onPress={() => onNavigate?.('reward-checkout', { item })}
          activeOpacity={0.85}
        >
          <Text style={styles.redeemBtnText}>Proceed to Redeem →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },

  /* Header */
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },

  rewardsOnlyBadge: {
    backgroundColor: 'rgba(124,58,237,0.15)', borderWidth: 1, borderColor: 'rgba(124,58,237,0.25)',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5,
  },
  rewardsOnlyText: { fontSize: 11, fontWeight: '700', color: '#A78BFA' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120, gap: 14 },

  /* Card 1: Balance Card */
  balanceCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: '#120F1D', borderWidth: 1, borderColor: 'rgba(124,58,237,0.2)',
    borderRadius: 20, padding: 20,
  },
  balanceIconWrap: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(124,58,237,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  balanceLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.2, marginBottom: 4 },
  balanceVal: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },

  /* Card 2: Item Card */
  itemCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#121019', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20, padding: 16, height: 74,
  },
  itemIconSquare: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  itemPtsWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, marginLeft: 16 },
  itemPtsText: { fontSize: 16, fontWeight: '800', color: '#A78BFA' },
  closeBtn: { padding: 8 },
  emptyCartText: { fontSize: 13, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },

  /* Card 3: Summary Card */
  summaryCard: {
    backgroundColor: '#121019', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20, padding: 18, gap: 14,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 14, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  summaryPts: { fontSize: 15, fontWeight: '800', color: '#A78BFA' },
  summaryFree: { fontSize: 14, fontWeight: '800', color: '#22C55E' },

  /* Bottom Bar */
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#050507', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 20, paddingVertical: 14, paddingBottom: 28,
  },
  redeemBtn: {
    height: 56, borderRadius: 18, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  redeemBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
