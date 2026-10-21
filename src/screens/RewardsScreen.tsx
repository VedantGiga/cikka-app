import '@/utils/applyGlobalFont';
import { CikkaIcon } from '@/components/CikkaComponents';
import { HubbleCouponsSection } from '@/components/HubbleCouponsSection';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { HubbleAppService } from '@/services/hubbleService';
import { useNavVisibility } from '../context/NavVisibilityContext';

const { width } = Dimensions.get('window');

type RewardTab = 'real' | 'coupons';

const RECOMMENDED = [
  {
    id: 1,
    cat: 'ROCKSTAR GAMES',
    title: 'Grand Theft Auto VI',
    pts: '15,000',
    left: '12 left',
    icon: 'Monitor',
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&q=80',
    accent: '#c084fc',
  },
  {
    id: 2,
    cat: 'VOUCHER',
    title: 'Swiggy Money Voucher',
    pts: '1,000',
    left: '5 left',
    icon: 'Gift',
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&q=80',
    accent: '#fb923c',
  },
];

const HOT_PICKS = [
  {
    id: 3,
    badge: 'NEW',
    badgeColor: '#059669',
    cat: 'ELECTRONICS',
    title: 'Sony WH-1000XM5',
    pts: '25,000',
    mrp: 'MRP ₹30,000',
    icon: 'Headphones',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80',
    accent: '#38bdf8',
  },
  {
    id: 4,
    badge: 'HOT',
    badgeColor: '#DC2626',
    cat: 'SUBSCRIPTION',
    title: 'Spotify Premium 12M',
    pts: '4,000',
    mrp: 'MRP ₹1,200',
    icon: 'Music',
    image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&q=80',
    accent: '#4ade80',
  },
  {
    id: 5,
    badge: 'LOW STOCK',
    badgeColor: '#D97706',
    cat: 'FASHION',
    title: 'Classic Jacket',
    pts: '5,000',
    mrp: 'MRP ₹2,500',
    icon: 'Shirt',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&q=80',
    accent: '#f59e0b',
  },
  {
    id: 6,
    badge: '',
    badgeColor: '',
    cat: 'TRAVEL',
    title: 'MakeMyTrip Voucher',
    pts: '10,000',
    mrp: 'MRP ₹5,000',
    icon: 'MapPin',
    image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=500&q=80',
    accent: '#60a5fa',
  },
];

export interface RewardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
  isActive?: boolean;
}

export default function RewardsScreen({ onNavigate, data, isActive = true }: RewardsScreenProps) {
  const [tab, setTab] = useState<RewardTab>(data?.tab || 'coupons');
  const [search, setSearch] = useState('');
  const [isCouponsSearchOpen, setIsCouponsSearchOpen] = useState(false);
  const { onScrollHandler, onScrollEndHandler } = useNavVisibility();

  // Sync tab whenever selected externally (e.g. from bottom navigation drag)
  React.useEffect(() => {
    if (data?.tab && (data.tab === 'real' || data.tab === 'coupons')) {
      setTab(data.tab);
      setIsCouponsSearchOpen(false);
    }
  }, [data?.tab]);

  // Pre-warm Hubble SSO session in background for instant opening
  React.useEffect(() => {
    HubbleAppService.fetchSSOToken().catch(() => {});
  }, []);

  return (
    <View style={styles.container}>
      {/* 1. Fixed Executive Header: Reward Store, Points, Cart (Always visible) */}
      <View style={[styles.stickyHeader, isCouponsSearchOpen && { paddingBottom: 4 }]}>
        <View style={[styles.headerRow, isCouponsSearchOpen && { marginBottom: 4 }]}>
          <Text style={styles.headerTitle}>Reward Store</Text>
          <View style={styles.headerRightGroup}>
            <View style={styles.balanceSummaryWrap}>
              <Text style={styles.headerBalanceRupee}>₹ 450</Text>
              <Text style={styles.headerDot}>•</Text>
              <CikkaIcon name="Star" color="#FBBF24" size={13} style={{ marginRight: 3 }} />
              <Text style={styles.headerBalancePoints}>1,250</Text>
            </View>
            <TouchableOpacity style={styles.cartBtn} activeOpacity={0.85} onPress={() => onNavigate?.('reward-cart')}>
              <CikkaIcon name="ShoppingBag" color="#FFFFFF" size={17} />
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>0</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Sleek Floating Segment Switcher (Coupons / Products) - Hidden during search */}
        {!isCouponsSearchOpen && (
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'coupons' && styles.tabBtnActive]}
              activeOpacity={0.85}
              onPress={() => {
                setTab('coupons');
                setIsCouponsSearchOpen(false);
              }}
            >
              <CikkaIcon name="Gift" color={tab === 'coupons' ? '#09090b' : 'rgba(255,255,255,0.6)'} size={15} />
              <Text style={[styles.tabText, tab === 'coupons' && styles.tabTextActive]}>Coupons</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'real' && styles.tabBtnActive]}
              activeOpacity={0.85}
              onPress={() => {
                setTab('real');
                setIsCouponsSearchOpen(false);
              }}
            >
              <CikkaIcon name="ShoppingBag" color={tab === 'real' ? '#09090b' : 'rgba(255,255,255,0.6)'} size={15} />
              <Text style={[styles.tabText, tab === 'real' && styles.tabTextActive]}>Products</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. Sleek Floating Search Bar for Products Tab */}
        {tab === 'real' && (
          <View style={styles.searchWrap}>
            <View style={styles.searchIconWrap}>
              <CikkaIcon name="Sliders" color="rgba(255,255,255,0.6)" size={14} />
            </View>
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search products & brands..."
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

          {/* Recommended Horizontal Cards */}
          <View style={styles.recommendedGrid}>
            {RECOMMENDED.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.recCard}
                activeOpacity={0.88}
                onPress={() => onNavigate?.('reward-product', { item: { ...p, isRealProduct: true } })}
              >
                <View style={styles.recImageWrap}>
                  <Image source={{ uri: p.image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
                  <LinearGradient
                    colors={['transparent', 'rgba(10, 8, 16, 0.95)']}
                    locations={[0.2, 1]}
                    style={StyleSheet.absoluteFillObject}
                  />
                  <View style={styles.recIconFloatingBadge}>
                    <CikkaIcon name={p.icon as any} size={14} color="#FFFFFF" />
                  </View>
                </View>
                <View style={styles.recInfoArea}>
                  <Text style={styles.catText}>{p.cat}</Text>
                  <Text style={styles.titleText} numberOfLines={2}>
                    {p.title}
                  </Text>
                  <View style={styles.recRow}>
                    <View style={styles.pointsPill}>
                      <CikkaIcon name="Star" color="#FBBF24" size={12} />
                      <Text style={styles.ptsText}>{p.pts}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Double Points Promo Showcase */}
          <View style={styles.sponsoredWrap}>
            <LinearGradient
              colors={['#1c0c32', '#2d1250', '#4a1d82']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.sponsoredCard}
            >
              <View style={styles.sponsoredContent}>
                <View style={styles.sponsoredBadge}>
                  <Text style={styles.sponsoredBadgeText}>SPONSORED</Text>
                </View>
                <Text style={styles.sponsoredTitle}>Double Points!</Text>
                <Text style={styles.sponsoredSub}>Claim extra rewards on your favourite catalog.</Text>
              </View>
              <View style={styles.giftIconWrap}>
                <CikkaIcon name="Gift" size={26} color="#e9d5ff" />
              </View>
            </LinearGradient>
          </View>

          <Text style={styles.sectionLabel}>🔥 HOT PICKS</Text>

          {/* Hot Picks 2-Column Grid */}
          <View style={styles.productGrid}>
            {HOT_PICKS.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.productCard}
                activeOpacity={0.88}
                onPress={() => onNavigate?.('reward-product', { item: { ...p, isRealProduct: true } })}
              >
                <View style={styles.productTopArea}>
                  <Image source={{ uri: p.image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
                  <LinearGradient
                    colors={['transparent', 'rgba(10, 8, 16, 0.95)']}
                    locations={[0.2, 1]}
                    style={StyleSheet.absoluteFillObject}
                  />
                  {p.badge ? (
                    <View style={[styles.badge, { backgroundColor: p.badgeColor }]}>
                      <Text style={styles.badgeText}>{p.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.productInfoArea}>
                  <Text style={styles.catText}>{p.cat}</Text>
                  <Text style={styles.titleText} numberOfLines={2}>
                    {p.title}
                  </Text>
                  <View style={styles.productPtsRow}>
                    <View style={styles.pointsPill}>
                      <CikkaIcon name="Star" color="#FBBF24" size={11} />
                      <Text style={styles.ptsText}>{p.pts}</Text>
                    </View>
                  </View>
                  <View style={styles.productRowFooter}>
                    <Text style={styles.mrpText}>{p.mrp}</Text>
                    <CikkaIcon name="PlusCircle" size={16} color="rgba(255,255,255,0.4)" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      ) : (
        /* Inline Hubble Money Coupons Section */
        <View style={[styles.couponsTabWrap, isCouponsSearchOpen && { paddingBottom: 0 }]}>
          <HubbleCouponsSection
            userPhone="9876543210"
            userName="Cikka Customer"
            onNavigate={onNavigate}
            isActive={isActive && tab === 'coupons'}
            onSearchOpenChange={setIsCouponsSearchOpen}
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
  container: { flex: 1, backgroundColor: '#050408' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 88 },

  stickyHeader: { backgroundColor: '#050408', paddingHorizontal: 20, paddingTop: 48, paddingBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#ffffff', letterSpacing: -0.5 },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  balanceSummaryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerBalanceRupee: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  headerDot: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '700',
  },
  headerBalancePoints: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  cartBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#A855F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },

  /* Sleek Floating Pill Segment (No Chalky Blue Boxes) */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 999,
    padding: 3,
    marginBottom: 14,
    height: 44,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 999,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 0.2,
  },
  tabTextActive: {
    color: '#09090b',
    fontWeight: '800',
  },

  couponsTabWrap: {
    flex: 1,
    paddingHorizontal: 0,
    paddingBottom: 75,
  },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    marginBottom: 14,
  },

  /* Recommended Cards - Vibrant Visual Showcase */
  recommendedGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  recCard: {
    flex: 1,
    backgroundColor: '#0f0c18',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 4,
  },
  recImageWrap: {
    height: 138,
    position: 'relative',
    backgroundColor: '#161224',
  },
  recIconFloatingBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recInfoArea: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 16,
  },
  catText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.45)',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  titleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 18,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ptsText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FBBF24',
  },
  leftText: {
    fontSize: 10.5,
    color: 'rgba(255, 255, 255, 0.45)',
    fontWeight: '600',
  },

  /* Sponsored Pass Banner */
  sponsoredWrap: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sponsoredCard: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.3)',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sponsoredContent: {
    flex: 1,
    paddingRight: 12,
  },
  sponsoredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  sponsoredBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  sponsoredTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  sponsoredSub: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.75)',
    lineHeight: 17,
  },
  giftIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Hot Picks Grid */
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
  },
  productCard: {
    width: (width - 52) / 2,
    backgroundColor: '#0f0c18',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 3,
  },
  productTopArea: {
    height: 120,
    backgroundColor: '#161224',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  badgeText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  productInfoArea: {
    padding: 12,
  },
  productPtsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  productRowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mrpText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.4)',
    textDecorationLine: 'line-through',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    height: 42,
    marginTop: 6,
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

