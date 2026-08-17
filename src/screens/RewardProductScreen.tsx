import React from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface RewardProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardProductScreen({ onNavigate, onBack, data }: RewardProductScreenProps) {
  const item = data?.item || {
    title: 'Sony WH-1000XM5 Headphones',
    brand: 'SONY',
    pts: '2,499 pts',
    ptsNum: 2499,
  };

  const currentPts = 8204;
  const afterPts = currentPts - item.ptsNum;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Hero Image Header ── */}
        <View style={styles.heroWrap}>
          <LinearGradient colors={['#1E1E2E', '#0B0B0F']} style={StyleSheet.absoluteFill} />
          <CikkaIcon name="Headphones" color="rgba(255,255,255,0.18)" size={100} />

          <LinearGradient colors={['transparent', '#0B0B0F']} style={styles.heroBottomFade} />

          {/* Top buttons */}
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.glassBtn} onPress={onBack} activeOpacity={0.8}>
              <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addCartBtn}
              onPress={() => onNavigate?.('reward-cart', { item })}
              activeOpacity={0.85}
            >
              <CikkaIcon name="ShoppingBag" color="#fff" size={15} />
              <Text style={styles.addCartText}>Add to C-Cart</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Details ── */}
        <View style={styles.detailsBody}>
          <Text style={styles.brandText}>{item.brand}</Text>
          <Text style={styles.titleText}>{item.title}</Text>

          <View style={styles.ptsRow}>
            <CikkaIcon name="Star" color="#A78BFA" size={20} />
            <Text style={styles.ptsText}>{item.pts}</Text>
            <View style={styles.freeBadge}>
              <Text style={styles.freeBadgeText}>FREE Redemption</Text>
            </View>
          </View>

          <Text style={styles.descText}>
            Redeem this product using your CI Points. No payment required – it's completely free for you.
          </Text>

          {/* Balance card */}
          <LinearGradient colors={['rgba(139,92,246,0.2)', 'rgba(139,92,246,0.08)']} style={styles.balanceCard}>
            <CikkaIcon name="Star" color="#A78BFA" size={24} />
            <View>
              <Text style={styles.balanceTitle}>Your Balance: {currentPts.toLocaleString()} pts</Text>
              <Text style={styles.balanceSub}>After redemption: {afterPts.toLocaleString()} pts</Text>
            </View>
          </LinearGradient>

          {/* Delivery info */}
          <View style={styles.deliveryCard}>
            <Text style={styles.deliveryTitle}>Delivery Info</Text>
            <Text style={styles.deliverySub}>
              Delivered within 5–7 business days. Free shipping on all reward redemptions.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bottomCtaBtn}
          onPress={() => onNavigate?.('reward-cart', { item })}
          activeOpacity={0.85}
        >
          <CikkaIcon name="ShoppingBag" color="#fff" size={18} />
          <Text style={styles.bottomCtaText}>Go to C-Cart</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollContent: { paddingBottom: 100 },

  heroWrap: {
    height: 300, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  heroBottomFade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 60 },
  topBar: {
    position: 'absolute', top: 48, left: 20, right: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    zIndex: 50,
  },
  glassBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(20,20,28,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  addCartBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    height: 36, paddingHorizontal: 16, borderRadius: 18,
    backgroundColor: '#7C3AED',
  },
  addCartText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  detailsBody: { paddingHorizontal: 20, paddingTop: 12 },
  brandText: { fontSize: 11, fontWeight: '700', color: '#A78BFA', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  titleText: { fontSize: 24, fontWeight: '800', color: '#fff', lineHeight: 30, marginBottom: 12 },

  ptsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  ptsText: { fontSize: 22, fontWeight: '800', color: '#A78BFA' },
  freeBadge: {
    backgroundColor: 'rgba(139,92,246,0.1)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3,
  },
  freeBadgeText: { fontSize: 11, color: '#A78BFA', fontWeight: '600' },

  descText: { fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 20, marginBottom: 20 },

  balanceCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 18, padding: 16, marginBottom: 14,
  },
  balanceTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  balanceSub: { fontSize: 12, color: '#A78BFA' },

  deliveryCard: {
    backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18, padding: 16,
  },
  deliveryTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 4 },
  deliverySub: { fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 18 },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#050507', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 20, paddingVertical: 14, paddingBottom: 24,
  },
  bottomCtaBtn: {
    height: 52, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  bottomCtaText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
