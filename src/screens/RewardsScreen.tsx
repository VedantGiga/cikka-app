import '@/utils/applyGlobalFont';
import { CikkaIcon } from '@/components/CikkaComponents';
import { HubbleCouponsSection } from '@/components/HubbleCouponsSection';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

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

export interface RewardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

import { HubbleAppService } from '@/services/hubbleService';
import { useNavVisibility } from '../context/NavVisibilityContext';

export default function RewardsScreen({ onNavigate, data }: RewardsScreenProps) {
  const [tab, setTab] = useState<RewardTab>(data?.tab || 'coupons');
  const [search, setSearch] = useState('');
  const { onScrollHandler, onScrollEndHandler } = useNavVisibility();

  // Pre-warm Hubble SSO session in background for instant opening
  React.useEffect(() => {
    HubbleAppService.fetchSSOToken().catch(() => { });
  }, []);

  return (
    <View style={styles.container}>
      {/* 1. Fixed Header (Reward Store Title + CI Points + Cart + Tab Bar + Search Bar) */}
      <View style={styles.stickyHeader}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Reward Store</Text>
          <View style={styles.headerRightGroup}>
            <View style={styles.balanceSummaryWrap}>
              <Text style={styles.headerBalanceRupee}>₹ 450</Text>
              <Text style={styles.headerDot}>•</Text>
              <CikkaIcon name="Star" color="#FBBF24" size={13} style={{ marginRight: 3 }} />
              <Text style={styles.headerBalancePoints}>1,250</Text>
            </View>
            <TouchableOpacity style={styles.cartBtn} onPress={() => onNavigate?.('reward-cart')}>
              <CikkaIcon name="ShoppingBag" color="#FFFFFF" size={17} />
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>0</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab toggle (Coupons vs Products) */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'coupons' && styles.tabBtnActive]}
            onPress={() => setTab('coupons')}
          >
            <CikkaIcon name="Gift" color={tab === 'coupons' ? '#0F172A' : '#A78BFA'} size={16} />
            <Text style={[styles.tabText, tab === 'coupons' && styles.tabTextActive]}>Coupons</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'real' && styles.tabBtnActive]}
            onPress={() => setTab('real')}
          >
            <CikkaIcon name="Box" color={tab === 'real' ? '#0F172A' : '#A78BFA'} size={16} />
            <Text style={[styles.tabText, tab === 'real' && styles.tabTextActive]}>Products</Text>
          </TouchableOpacity>
        </View>

        {/* Search — render only on 'real' Rewards tab */}
        {tab === 'real' && (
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
        )}
      </View>

      {/* 4. Tab Content Body */}
      {tab === 'real' ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={onScrollHandler}
          scrollEventThrottle={16}
          onScrollEndDrag={onScrollEndHandler}
          onMomentumScrollEnd={onScrollEndHandler}
        >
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
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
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
        </ScrollView>
      ) : (
        /* Inline Hubble Money Coupons Section */
        <View style={styles.couponsTabWrap}>
          <HubbleCouponsSection
            userPhone="9876543210"
            userName="Cikka Customer"
            onNavigate={onNavigate}
            onOrderSuccess={(order) => {
              console.log('Hubble Order Success:', order);
            }}
          />
        </View>
      )}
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
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  balanceSummaryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerBalanceRupee: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  headerDot: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '700',
  },
  headerBalancePoints: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cartBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E1B2A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#A855F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#161522',
    borderRadius: 24,
    padding: 4,
    marginBottom: 16,
    height: 48,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 20,
  },
  tabBtnActive: {
    backgroundColor: '#D8E2ED',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },

  couponsTabWrap: {
    flex: 1,
    paddingHorizontal: 0,
    paddingBottom: 75,
  },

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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    height: 44,
    marginTop: 8,
  },
  searchIconWrap: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 13,
    fontWeight: '500',
  },
});

