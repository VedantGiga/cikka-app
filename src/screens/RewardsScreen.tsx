import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, TextInput, Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

type RewardTab = 'real' | 'coupons';

const RECOMMENDED = [
  { 
    id: 1, 
    cat: 'ROCKSTAR GAMES', 
    title: 'Grand Theft Auto VI', 
    pts: '15,000', 
    left: '12 left', 
    icon: 'Monitor'
  },
  { 
    id: 2, 
    cat: 'VOUCHER', 
    title: 'Swiggy Money Voucher', 
    pts: '1,000', 
    left: '5 left', 
    icon: 'Gift' 
  },
];

const HOT_PICKS = [
  {
    id: 3, badge: 'NEW', badgeColor: '#059669',
    cat: 'ELECTRONICS', title: 'Sony WH-1000XM5',
    pts: '25,000', mrp: 'MRP ₹30,000', icon: 'Headphones'
  },
  {
    id: 4, badge: 'HOT', badgeColor: '#DC2626',
    cat: 'SUBSCRIPTION', title: 'Spotify Premium 12M',
    pts: '4,000', mrp: 'MRP ₹1,200', icon: 'Music'
  },
  {
    id: 5, badge: 'LOW STOCK', badgeColor: '#D97706',
    cat: 'FASHION', title: 'Classic Jacket',
    pts: '5,000', mrp: 'MRP ₹2,500', icon: 'Shirt'
  },
  {
    id: 6, badge: '', badgeColor: '',
    cat: 'TRAVEL', title: 'MakeMyTrip Voucher',
    pts: '10,000', mrp: 'MRP ₹5,000', icon: 'MapPin'
  },
];

const COUPON_GRID_DATA = [
  {
    id: 11, badge: '', badgeColor: '',
    cat: 'PREMIUM SHOPPING', title: 'Cikka Mall',
    pts: '6,250', mrp: 'MRP ₹1,000', icon: 'Store'
  },
  {
    id: 12, badge: 'NEW', badgeColor: '#059669',
    cat: 'WATCHES', title: 'Helios',
    pts: '31,350', mrp: 'MRP ₹5,000', icon: 'Watch'
  },
  {
    id: 13, badge: 'HOT', badgeColor: '#DC2626',
    cat: 'LUXURY', title: 'Diesel',
    pts: '12,500', mrp: '', icon: 'Shirt'
  },
  {
    id: 14, badge: '', badgeColor: '',
    cat: 'LUXURY', title: 'Emporio Armani',
    pts: '47,000', mrp: '', icon: 'Tag'
  },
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
            <Text style={styles.headerTitle}>Reward store</Text>
            <TouchableOpacity style={styles.cartBtn} onPress={() => onNavigate?.('reward-cart')}>
              <CikkaIcon name="ShoppingBag" color="#8B5CF6" size={16} />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.searchWrap}>
            <View style={styles.searchIconWrap}>
              <CikkaIcon name="Sliders" color="rgba(255,255,255,0.6)" size={14} />
            </View>
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search here..."
              placeholderTextColor="rgba(255,255,255,0.4)"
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
          <Text style={styles.ptsBannerLabel}>YOUR CI POINTS</Text>
          <View style={styles.ptsBannerRight}>
            <CikkaIcon name="Star" color="#FBBF24" size={20} />
            <Text style={styles.ptsBannerValue}>8,204 pts</Text>
          </View>
        </View>

        {tab === 'real' ? (
          <>
            <Text style={styles.sectionLabel}>SPECIALLY RECOMMENDED FOR YOU</Text>
            
            <View style={styles.recommendedGrid}>
              {RECOMMENDED.map((p) => (
                <TouchableOpacity 
                  key={p.id} 
                  style={styles.recCard} 
                  activeOpacity={0.85}
                  onPress={() => onNavigate?.('reward-product', { item: { ...p, isRealProduct: true } })}
                >
                  <View style={styles.recIconArea}>
                    <CikkaIcon name={p.icon as any} size={48} color="rgba(255,255,255,0.15)" />
                  </View>
                  <View style={styles.recInfoArea}>
                    <Text style={styles.catText}>{p.cat}</Text>
                    <Text style={styles.titleText} numberOfLines={2}>{p.title}</Text>
                    <View style={styles.recRow}>
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                        <CikkaIcon name="Star" color="#A78BFA" size={12} />
                        <Text style={styles.ptsText}>{p.pts}</Text>
                      </View>
                      <Text style={styles.leftText}>{p.left}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.sponsoredWrap}>
              <LinearGradient 
                colors={['#08050E', '#08050E', '#160B2C', '#32165F', '#451D7F']} 
                locations={[0, 0.35, 0.6, 0.85, 1]}
                start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} 
                style={styles.sponsoredCard}
              >
                <View style={styles.sponsoredBadge}>
                  <Text style={styles.sponsoredBadgeText}>SPONSORED</Text>
                </View>
                <Text style={styles.sponsoredTitle}>Double Points!</Text>
                <Text style={styles.sponsoredSub}>Claim extra rewards today.</Text>
                <View style={styles.giftIconWrap}>
                   <CikkaIcon name="Gift" size={26} color="#A78BFA" />
                </View>
              </LinearGradient>
            </View>

            <Text style={styles.sectionLabel}>🔥 HOT PICKS</Text>
            <View style={styles.productGrid}>
              {HOT_PICKS.map((p) => (
                <TouchableOpacity 
                  key={p.id} 
                  style={styles.productCard} 
                  activeOpacity={0.85}
                  onPress={() => onNavigate?.('reward-product', { item: { ...p, isRealProduct: true } })}
                >
                  <View style={styles.productTopArea}>
                    {p.badge ? (
                      <View style={[styles.badge, { backgroundColor: p.badgeColor }]}>
                        <Text style={styles.badgeText}>{p.badge}</Text>
                      </View>
                    ) : null}
                    <CikkaIcon name={p.icon as any} size={48} color="rgba(255,255,255,0.2)" />
                  </View>
                  <View style={styles.productInfoArea}>
                    <Text style={styles.catText}>{p.cat}</Text>
                    <Text style={styles.titleText} numberOfLines={2}>{p.title}</Text>
                    <View style={styles.productPtsRow}>
                      <CikkaIcon name="Star" color="#A78BFA" size={12} />
                      <Text style={styles.ptsText}>{p.pts}</Text>
                    </View>
                    <View style={styles.productRowFooter}>
                      <Text style={styles.mrpText}>{p.mrp}</Text>
                      <CikkaIcon name="PlusCircle" size={16} color="rgba(255,255,255,0.2)" />
                    </View>
                  </View>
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

            <View style={styles.sponsoredWrap}>
              <LinearGradient
                colors={['#000000', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.25)']}
                start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
                style={{ borderRadius: 24, padding: 1, marginBottom: 24 }}
              >
                <LinearGradient 
                  colors={['#000000', '#0A0A0F', '#2C2C35', '#45454E']} 
                  locations={[0, 0.5, 0.85, 1]}
                  start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} 
                  style={[styles.sponsoredCard, { borderRadius: 23, borderWidth: 0, marginBottom: 0 }]}
                >
                  <View style={[styles.sponsoredBadge, { backgroundColor: 'transparent', paddingHorizontal: 0, marginBottom: 4 }]}>
                    <Text style={[styles.sponsoredBadgeText, { color: '#52525B' }]}>AD</Text>
                  </View>
                  <Text style={[styles.sponsoredTitle, { color: '#E5E7EB', fontSize: 24 }]}>Premium Deals</Text>
                  <Text style={[styles.sponsoredSub, { color: '#71717A', fontWeight: '600' }]}>Unlock exclusive partner coupons.</Text>
                  <View style={[styles.giftIconWrap, { backgroundColor: 'rgba(255,255,255,0.05)', marginTop: 8 }]}>
                     <CikkaIcon name="Percent" size={20} color="#A1A1AA" />
                  </View>
                </LinearGradient>
              </LinearGradient>
            </View>

            <View style={styles.productGrid}>
              {COUPON_GRID_DATA.map((p) => (
                <TouchableOpacity 
                  key={p.id} 
                  style={styles.productCard} 
                  activeOpacity={0.85}
                  onPress={() => onNavigate?.('reward-product', { item: p })}
                >
                  <View style={styles.productTopArea}>
                    {p.badge ? (
                      <View style={[styles.badge, { backgroundColor: p.badgeColor }]}>
                        <Text style={styles.badgeText}>{p.badge}</Text>
                      </View>
                    ) : null}
                    <CikkaIcon name={p.icon as any} size={48} color="rgba(255,255,255,0.2)" />
                  </View>
                  <View style={styles.productInfoArea}>
                    <Text style={styles.catText}>{p.cat}</Text>
                    <Text style={styles.titleText} numberOfLines={2}>{p.title}</Text>
                    <View style={styles.productPtsRow}>
                      <CikkaIcon name="Star" color="#A78BFA" size={12} />
                      <Text style={styles.ptsText}>{p.pts}</Text>
                    </View>
                    <View style={styles.productRowFooter}>
                      <Text style={styles.mrpText}>{p.mrp}</Text>
                      <CikkaIcon name="PlusCircle" size={16} color="rgba(255,255,255,0.2)" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 88 },

  stickyHeader: { backgroundColor: '#050507', paddingHorizontal: 20, paddingTop: 48, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  cartBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 24, height: 48, paddingHorizontal: 12,
  },
  searchIconWrap: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14 },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12, padding: 4, marginHorizontal: 20, marginBottom: 16,
  },
  tabBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#6D28D9' },
  tabText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  tabTextActive: { color: '#fff' },

  ptsBanner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20, marginBottom: 24,
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
  },
  ptsBannerLabel: {
    fontSize: 11, color: 'rgba(255,255,255,0.6)',
    fontWeight: '800', letterSpacing: 1,
  },
  ptsBannerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ptsBannerValue: { fontSize: 18, fontWeight: '800', color: '#E5E7EB' },

  sectionLabel: {
    fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1, textTransform: 'uppercase',
    paddingHorizontal: 20, marginBottom: 14,
  },

  recommendedGrid: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 24,
  },
  recCard: {
    flex: 1, backgroundColor: '#18161E', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  recIconArea: { height: 110, backgroundColor: '#1E1B26', alignItems: 'center', justifyContent: 'center' },
  recInfoArea: { padding: 12 },
  catText: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.4)', marginBottom: 4 },
  titleText: { fontSize: 13, fontWeight: '800', color: '#fff', marginBottom: 8, lineHeight: 18 },
  recRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ptsText: { fontSize: 12, fontWeight: '800', color: '#A78BFA' },
  leftText: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },

  sponsoredWrap: { paddingHorizontal: 20 },
  sponsoredCard: {
    borderRadius: 24, padding: 20, 
    borderWidth: 0,
    overflow: 'hidden',
  },
  sponsoredBadge: {
    alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 10,
  },
  sponsoredBadgeText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 1 },
  sponsoredTitle: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 6 },
  sponsoredSub: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 16 },
  giftIconWrap: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  productGrid: {
    flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 12,
  },
  productCard: {
    width: (width - 52) / 2,
    backgroundColor: '#18161E',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16, overflow: 'hidden', marginBottom: 12,
  },
  productTopArea: {
    height: 110, backgroundColor: '#1E1B26', alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  badge: {
    position: 'absolute', top: 10, left: 10,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#fff' },
  productInfoArea: { padding: 12 },
  productPtsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  productRowFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mrpText: { fontSize: 11, color: 'rgba(255,255,255,0.4)', textDecorationLine: 'line-through' },

  catsScroll: { marginBottom: 16 },
  catsRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 4 },
  catPill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  catPillActive: { backgroundColor: '#D946EF', borderColor: '#D946EF' },
  catPillText: { fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },
  catPillTextActive: { color: '#fff', fontWeight: '800' },
});
