import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, TextInput, Dimensions, Image
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

type RewardTab = 'real' | 'coupons';

const PRODUCTS = [
  { name: 'Sony WH-1000XM5', brand: 'Sony', pts: '2,499 pts', img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80', badge: 'POPULAR' },
  { name: 'Apple AirPods Pro', brand: 'Apple', pts: '1,899 pts', img: 'https://images.unsplash.com/photo-1606741965509-717d58e18f32?w=400&q=80', badge: 'NEW' },
  { name: 'Nike Air Max 270', brand: 'Nike', pts: '1,200 pts', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80', badge: '' },
  { name: 'Kindle Paperwhite', brand: 'Amazon', pts: '890 pts', img: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=400&q=80', badge: '' },
];

const COUPONS = [
  { brand: 'Zomato', disc: '40% off', minOrder: 'Min order ₹299', pts: '500 pts', color: '#EF4444', emoji: '🍕' },
  { brand: 'Swiggy', disc: '₹100 off', minOrder: 'Min order ₹199', pts: '300 pts', color: '#F97316', emoji: '🛵' },
  { brand: 'BookMyShow', disc: '2 free tickets', minOrder: 'Any movie', pts: '800 pts', color: '#EF4444', emoji: '🎬' },
  { brand: 'Myntra', disc: '30% off', minOrder: 'Min order ₹999', pts: '600 pts', color: '#EC4899', emoji: '👗' },
];

const COUPON_CATS = ['All', 'Food & Dining', 'Shopping', 'Travel'];

export interface RewardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function RewardsScreen({ onNavigate }: RewardsScreenProps) {
  const [tab, setTab] = useState<RewardTab>('real');
  const [activeCat, setActiveCat] = useState('All');
  const [search, setSearch] = useState('');

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        {/* Sticky header */}
        <View style={styles.stickyHeader}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Reward Store</Text>
            <TouchableOpacity style={styles.cartBtn} onPress={() => onNavigate?.('reward-cart')}>
              <CikkaIcon name="ShoppingBag" color="#A78BFA" size={17} />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.searchWrap}>
            <View style={styles.searchIconWrap}>
              <CikkaIcon name="Search" color="rgba(255,255,255,0.6)" size={14} />
            </View>
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search here..."
              placeholderTextColor="rgba(255,255,255,0.3)"
            />
          </View>
        </View>

        {/* Tab toggle */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'real' && styles.tabBtnActive]}
            onPress={() => setTab('real')}
          >
            <Text style={[styles.tabText, tab === 'real' && styles.tabTextActive]}>Real Products</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'coupons' && styles.tabBtnActive]}
            onPress={() => setTab('coupons')}
          >
            <Text style={[styles.tabText, tab === 'coupons' && styles.tabTextActive]}>Coupons</Text>
          </TouchableOpacity>
        </View>

        {/* Points banner */}
        <View style={styles.ptsBanner}>
          <Text style={styles.ptsBannerLabel}>Your CI Points</Text>
          <View style={styles.ptsBannerRight}>
            <CikkaIcon name="Star" color="#FBBF24" size={18} />
            <Text style={styles.ptsBannerValue}>8,204 pts</Text>
          </View>
        </View>

        {tab === 'real' ? (
          <>
            <Text style={styles.sectionLabel}>FEATURED REWARDS</Text>
            <View style={styles.productGrid}>
              {PRODUCTS.map((p, i) => (
                <TouchableOpacity key={i} style={styles.productCard} activeOpacity={0.85}>
                  {p.badge ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{p.badge}</Text>
                    </View>
                  ) : null}
                  <Image source={{ uri: p.img }} style={styles.productImg} resizeMode="cover" />
                  <View style={styles.productInfo}>
                    <Text style={styles.productBrand}>{p.brand}</Text>
                    <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                    <View style={styles.productPtsRow}>
                      <CikkaIcon name="Star" color="#FBBF24" size={12} />
                      <Text style={styles.productPts}>{p.pts}</Text>
                    </View>
                  </View>
                  <TouchableOpacity style={styles.redeemBtn}>
                    <Text style={styles.redeemBtnText}>Redeem</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : (
          <>
            {/* Category pills */}
            <ScrollView
              horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catsRow}
              style={styles.catsScroll}
            >
              {COUPON_CATS.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catPill, activeCat === cat && styles.catPillActive]}
                  onPress={() => setActiveCat(cat)}
                >
                  <Text style={[styles.catPillText, activeCat === cat && styles.catPillTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Coupon list */}
            <View style={styles.couponList}>
              {COUPONS.map((c, i) => (
                <View key={i} style={styles.couponCard}>
                  <View style={[styles.couponLeft, { backgroundColor: c.color + '22' }]}>
                    <Text style={styles.couponEmoji}>{c.emoji}</Text>
                  </View>
                  <View style={styles.couponMid}>
                    <Text style={styles.couponBrand}>{c.brand}</Text>
                    <Text style={styles.couponDisc}>{c.disc}</Text>
                    <Text style={styles.couponMin}>{c.minOrder}</Text>
                  </View>
                  <View style={styles.couponRight}>
                    <View style={[styles.couponPtsBadge, { borderColor: c.color + '66' }]}>
                      <Text style={[styles.couponPtsText, { color: c.color }]}>{c.pts}</Text>
                    </View>
                    <TouchableOpacity style={[styles.getCouponBtn, { backgroundColor: c.color }]}>
                      <Text style={styles.getCouponBtnText}>Get</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070c' },
  scroll: { flex: 1, backgroundColor: '#09070c' },
  scrollContent: { paddingBottom: 88 },

  stickyHeader: { backgroundColor: '#09070c', paddingHorizontal: 20, paddingTop: 48, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  cartBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 23, height: 46, paddingHorizontal: 12,
  },
  searchIconWrap: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#2A2A2E', borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 13 },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12, padding: 4, marginHorizontal: 20, marginBottom: 16,
  },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#7C3AED' },
  tabText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.4)' },
  tabTextActive: { color: '#fff' },

  ptsBanner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20, marginBottom: 16,
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#1F1F23',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
  },
  ptsBannerLabel: {
    fontSize: 10, color: 'rgba(255,255,255,0.5)',
    textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: '700',
  },
  ptsBannerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ptsBannerValue: { fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1, textTransform: 'uppercase',
    paddingHorizontal: 20, marginBottom: 14,
  },

  productGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 20, gap: 12,
  },
  productCard: {
    width: (width - 52) / 2,
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden',
  },
  badge: {
    position: 'absolute', top: 8, left: 8, zIndex: 2,
    backgroundColor: '#7C3AED', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#fff' },
  productImg: { width: '100%', height: 130 },
  productInfo: { padding: 10 },
  productBrand: {
    fontSize: 10, color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3,
  },
  productName: { fontSize: 13, fontWeight: '600', color: '#fff', marginBottom: 6, lineHeight: 17 },
  productPtsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  productPts: { fontSize: 12, color: '#FBBF24', fontWeight: '600' },
  redeemBtn: {
    marginHorizontal: 10, marginBottom: 10,
    height: 32, borderRadius: 8, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  redeemBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  catsScroll: { marginBottom: 4 },
  catsRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 12 },
  catPill: {
    paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  catPillActive: { backgroundColor: '#D069DD', borderColor: '#D069DD' },
  catPillText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  catPillTextActive: { color: '#fff', fontWeight: '600' },

  couponList: { paddingHorizontal: 20, gap: 12 },
  couponCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden',
  },
  couponLeft: {
    width: 70, height: 80, alignItems: 'center', justifyContent: 'center',
  },
  couponEmoji: { fontSize: 32 },
  couponMid: { flex: 1, padding: 12 },
  couponBrand: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 2 },
  couponDisc: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 2 },
  couponMin: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  couponRight: { padding: 12, alignItems: 'center', gap: 8 },
  couponPtsBadge: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6, borderWidth: 1,
  },
  couponPtsText: { fontSize: 11, fontWeight: '700' },
  getCouponBtn: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8,
  },
  getCouponBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
