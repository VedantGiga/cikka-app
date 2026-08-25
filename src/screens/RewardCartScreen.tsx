import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface RewardCartScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCartScreen({ onNavigate, onBack, data }: RewardCartScreenProps) {
  const [removed, setRemoved] = useState(false);

  let item = {
    title: 'Grand Theft Auto VI',
    cat: 'ROCKSTAR GAMES',
    pts: '15,000 pts',
    icon: 'Gamepad2',
  };

  if (data?.item) {
    if (typeof data.item === 'object') {
      item = { ...item, ...data.item };
    } else if (typeof data.item === 'string') {
      try {
        const parsed = JSON.parse(data.item);
        if (parsed && typeof parsed === 'object') {
          item = { ...item, ...parsed };
        }
      } catch (e) {
        // Safe fallback
      }
    }
  }

  const ptsText = removed ? '0 pts' : (item.pts || '15,000 pts');

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#170F2B', '#090510', '#060309']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeftGroup}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>C-Cart</Text>
        </View>
        <View style={styles.rewardsOnlyBadge}>
          <Text style={styles.rewardsOnlyText}>Rewards Only</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Card 1: Available CI Points Balance */}
        <LinearGradient
          colors={['#181128', '#110C1C']}
          start={{x: 0, y: 0}} end={{x: 1, y: 1}}
          style={styles.balanceCard}
        >
          <View style={styles.balanceIconWrap}>
            <CikkaIcon name="Sparkles" color="#A78BFA" size={24} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.balanceLabel}>AVAILABLE CI POINTS</Text>
            <Text style={styles.balanceVal}>8,204 pts</Text>
          </View>
        </LinearGradient>

        {/* Card 2: Cart Item Row */}
        {!removed ? (
          <View style={styles.itemCard}>
            <View style={styles.itemIconSquare}>
              <CikkaIcon name={item.icon || 'Gamepad2'} color="rgba(255,255,255,0.3)" size={24} />
            </View>
            <View style={styles.itemTextContainer}>
              <Text style={styles.brandText}>{item.cat || 'ROCKSTAR GAMES'}</Text>
              <Text style={styles.itemTitleText} numberOfLines={1}>{item.title}</Text>
              <View style={styles.itemPtsWrap}>
                <CikkaIcon name="Sparkles" color="#8B5CF6" size={13} />
                <Text style={styles.itemPtsText}>{item.pts || '15,000 pts'}</Text>
              </View>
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

        {/* Card 3: Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total CI Points</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.summaryPts}>{ptsText}</Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Payment</Text>
            <Text style={styles.summaryFree}>FREE</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky CTA */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.redeemBtnWrap}
          onPress={() => onNavigate?.('reward-checkout', { item: typeof item === 'object' ? JSON.stringify(item) : item })}
          disabled={removed}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            start={{x: 0, y: 0}} end={{x: 1, y: 0}}
            style={styles.redeemBtnGradient}
          >
            <Text style={styles.redeemBtnText}>Proceed to Redeem →</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060309' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
  },
  headerLeftGroup: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },

  rewardsOnlyBadge: {
    backgroundColor: 'rgba(124,58,237,0.15)', borderWidth: 1, borderColor: 'rgba(124,58,237,0.25)',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5,
  },
  rewardsOnlyText: { fontSize: 11, fontWeight: '700', color: '#A78BFA' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120, gap: 14 },

  balanceCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20, padding: 20,
  },
  balanceIconWrap: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  balanceLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.2, marginBottom: 4 },
  balanceVal: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },

  itemCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#110D1B', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 20, padding: 16,
  },
  itemIconSquare: {
    width: 56, height: 56, borderRadius: 14,
    backgroundColor: '#171224', alignItems: 'center', justifyContent: 'center',
    marginRight: 14,
  },
  itemTextContainer: { flex: 1 },
  brandText: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 2 },
  itemTitleText: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 4 },
  itemPtsWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  itemPtsText: { fontSize: 14, fontWeight: '800', color: '#8B5CF6' },
  closeBtn: { padding: 8 },
  emptyCartText: { fontSize: 13, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },

  summaryCard: {
    backgroundColor: '#110D1B', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 20, padding: 20, gap: 14,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 14, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  summaryPts: { fontSize: 15, fontWeight: '800', color: '#8B5CF6' },
  summaryFree: { fontSize: 14, fontWeight: '800', color: '#10B981' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#060309', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34,
  },
  redeemBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  redeemBtnGradient: {
    height: 56, width: '100%', alignItems: 'center', justifyContent: 'center',
    borderRadius: 16,
  },
  redeemBtnText: { fontSize: 16, fontWeight: '700', color: '#fff', includeFontPadding: false },
});
