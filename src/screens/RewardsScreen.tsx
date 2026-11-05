import { CikkaIcon } from '@/components/CikkaComponents';
import { HubbleCouponsSection } from '@/components/HubbleCouponsSection';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { useRewardCart } from '@/context/RewardCartContext';
import { HubbleAppService } from '@/services/hubbleService';
import '@/utils/applyGlobalFont';
import React, { useState, useCallback, useMemo } from 'react';
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';

const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');
import { FlashList } from '@shopify/flash-list';
import { useMallProducts } from '@/hooks/useMallProducts';
import { useNavScrollHandlers } from '../context/NavVisibilityContext';

const { width } = Dimensions.get('window');

type RewardTab = 'coupons' | 'real';

const normalizeRewardTab = (rawTab?: any): RewardTab => {
  if (!rawTab) return 'coupons';
  const val = String(rawTab).toLowerCase().trim();
  if (val === 'real' || val === 'products' || val === 'real-products' || val === 'product') {
    return 'real';
  }
  return 'coupons';
};

const CATEGORIES = ['Fashion', 'Cosmetic', 'Bags', 'Footwear'];

const REWARD_STORE_PRODUCTS = [
  {
    id: 1,
    cat: 'ROLEX',
    title: 'Oyster Perpetual Datejust 36',
    shortTitle: 'Oyster Perpetual D...',
    pts: '95,12,195 Pts',
    ptsNum: 9512195,
    rating: 5,
    desc: 'Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=85',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=85',
      'https://images.unsplash.com/photo-1547996160-71dfabb1a7b1?w=800&q=85',
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=85',
    ],
    colors: [
      { name: 'Midnight Black', hex: '#000000' },
      { name: 'Vintage Indigo', hex: '#3B3670' },
      { name: 'Amethyst Purple', hex: '#7C3AED' },
    ],
  },
  {
    id: 2,
    cat: 'PRESTIGE TIMEPI...',
    title: 'Prestige Chronograph Watch',
    shortTitle: 'Prestige Chronogr...',
    pts: '22,56,098 Pts',
    ptsNum: 2256098,
    rating: 5,
    desc: 'Swiss engineered precision chronograph featuring minimalist white ceramic strap and matte sapphire dial.',
    image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&q=85',
    images: [
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&q=85',
    ],
    colors: [
      { name: 'Arctic White', hex: '#FFFFFF' },
      { name: 'Obsidian Black', hex: '#18181B' },
    ],
  },
  {
    id: 3,
    cat: 'TIFFANY & CO.',
    title: 'Diamond Halo Solitaire Ring',
    shortTitle: 'Diamond Halo Solitaire...',
    pts: '17,68,293 Pts',
    ptsNum: 1768293,
    rating: 5,
    desc: 'Exquisite 1.5 carat round brilliant diamond with a halo of pavé diamonds set in platinum.',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=85',
    images: [
      'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=85',
    ],
    colors: [
      { name: 'Platinum Silver', hex: '#CBD5E1' },
      { name: 'Rose Gold', hex: '#F43F5E' },
    ],
  },
  {
    id: 4,
    cat: "LEVI'S VINTAGE",
    title: 'Vintage Distressed Denim Shorts',
    shortTitle: 'Vintage Denim Shorts',
    pts: '1,58,415 Pts',
    ptsNum: 158415,
    rating: 5,
    desc: 'Authentic 100% premium cotton vintage washed denim with tailored finish and signature copper hardware.',
    image: 'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=800&q=85',
    images: [
      'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=800&q=85',
    ],
    colors: [
      { name: 'Classic Indigo', hex: '#3B3670' },
      { name: 'Stone Washed', hex: '#94A3B8' },
    ],
  },
];

export interface RewardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
  isActive?: boolean;
}

interface RewardProductCardProps {
  item: any;
  onPress: (item: any) => void;
  index: number;
}

const RewardProductCard = React.memo(({ item, onPress, index }: RewardProductCardProps) => {
  const isLeft = index % 2 === 0;
  return (
    <View style={{ flex: 1, paddingLeft: isLeft ? 0 : 6, paddingRight: isLeft ? 6 : 0, marginBottom: 12 }}>
      <TouchableOpacity
        style={styles.referenceProductCard}
        activeOpacity={0.88}
        onPress={() => onPress(item)}
      >
        <View style={styles.cardImageArea}>
          <Image
            source={{ uri: item.image }}
            style={StyleSheet.absoluteFillObject}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        </View>

        <View style={styles.cardBottomMeta}>
          <View style={styles.cardMetaTopRow}>
            <Text style={styles.cardBrandText} numberOfLines={1}>{item.cat}</Text>
            <View style={styles.cardRatingPill}>
              <CikkaIcon name="Star" color="#FBBF24" size={11} />
              <Text style={styles.cardRatingText}>{item.rating}</Text>
            </View>
          </View>

          <Text style={styles.cardTitleText} numberOfLines={1}>
            {item.shortTitle || item.title}
          </Text>

          <View style={styles.cardPointsRow}>
            <Image
              source={CI_COIN_IMAGE}
              style={{ width: 13, height: 13, marginRight: 4 }}
              contentFit="contain"
            />
            <Text style={styles.cardPointsText}>{item.pts}</Text>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
});

export default function RewardsScreen({ onNavigate, data, isActive = true }: RewardsScreenProps) {
  const { user } = useAuth();
  const { wallet } = useWallet();
  const { cartCount } = useRewardCart();
  const [tab, setTab] = useState<RewardTab>(() => normalizeRewardTab(data?.tab));
  const [selectedCategory, setSelectedCategory] = useState<string>('Fashion');
  const [search, setSearch] = useState('');
  const [isCouponsSearchOpen, setIsCouponsSearchOpen] = useState(false);
  const { onScrollHandler, onScrollEndHandler } = useNavScrollHandlers();
  const { products: mallProducts, refreshing, refresh } = useMallProducts();

  const combinedProducts = useMemo(() => {
    const liveRewards = (mallProducts || []).map((p) => {
      // Standard Cikka valuation: 1 CI Point = ₹1 Face Value
      const points = Math.round(p.price);
      return {
        id: p.id,
        cat: (p.category || p.brand || 'EXCLUSIVE').toUpperCase(),
        brand: p.brand || 'Cikka Mall',
        title: p.title,
        shortTitle: p.title.length > 22 ? p.title.slice(0, 20) + '...' : p.title,
        pts: `${points.toLocaleString('en-IN')} Pts`,
        ptsNum: points,
        rating: p.rating || 5,
        desc: p.description || '',
        image: p.image,
        images: p.images && p.images.length > 0 ? p.images : [p.image],
        colors:
          p.colors && p.colors.length > 0
            ? p.colors.map((c) => ({ name: c, hex: '#18181B' }))
            : [{ name: 'Default', hex: '#000000' }],
        sizes: p.sizes || ['Standard'],
        isRealProduct: true,
      };
    });

    const liveIds = new Set(liveRewards.map((p) => String(p.id)));
    const fallbackUnique = REWARD_STORE_PRODUCTS.filter((p) => !liveIds.has(String(p.id)));
    return [...liveRewards, ...fallbackUnique];
  }, [mallProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const catLower = selectedCategory.toLowerCase();
    let list = combinedProducts.filter((p) => {
      const pCat = (p.cat || '').toLowerCase();
      return pCat.includes(catLower) || catLower.includes(pCat);
    });
    if (list.length === 0) {
      list = combinedProducts;
    }
    if (!q) return list;
    return list.filter(
      (p) => p.title.toLowerCase().includes(q) || (p.cat && p.cat.toLowerCase().includes(q))
    );
  }, [search, selectedCategory, combinedProducts]);

  const handleProductPress = useCallback(
    (item: any) => {
      onNavigate?.('reward-product', { item: { ...item, isRealProduct: true } });
    },
    [onNavigate]
  );

  const renderProductItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <RewardProductCard item={item} onPress={handleProductPress} index={index} />
    ),
    [handleProductPress]
  );

  const keyExtractor = useCallback((item: any) => String(item.id), []);

  // Sync tab whenever selected externally (e.g. from bottom navigation drag or route param changes)
  React.useEffect(() => {
    if (data?.tab) {
      setTab(normalizeRewardTab(data.tab));
      setIsCouponsSearchOpen(false);
    }
  }, [data?.tab]);

  // Pre-warm Hubble SSO session in background for instant opening
  React.useEffect(() => {
    HubbleAppService.fetchSSOToken().catch(() => { });
  }, []);

  return (
    <View style={styles.container}>
      {/* 1. Fixed Executive Header: Reward Store, Points, Cart (Always visible) */}
      <View style={styles.stickyHeader}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Reward Store</Text>
          <View style={styles.headerRightGroup}>
            <TouchableOpacity
              style={styles.balanceSummaryWrap}
              activeOpacity={0.8}
              onPress={() => onNavigate?.('wallet')}
            >
              <Text style={styles.headerBalanceRupee}>₹ {Math.round(wallet.cashRupees)}</Text>
              <Text style={styles.headerDot}>•</Text>
              <Image
                source={CI_COIN_IMAGE}
                style={styles.headerCoinIcon}
                contentFit="contain"
              />
              <Text style={styles.headerBalancePoints}>{wallet.ciPoints.toLocaleString()}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cartBtn} activeOpacity={0.85} onPress={() => onNavigate?.('reward-cart')}>
              <CikkaIcon name="ShoppingBag" color="#FFFFFF" size={17} />
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Sleek Floating Segment Switcher (Coupons / Products) */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'coupons' && styles.tabBtnActive]}
            activeOpacity={0.85}
            onPress={() => {
              setTab('coupons');
              setIsCouponsSearchOpen(false);
            }}
          >
            <CikkaIcon
              name="Gift"
              color={tab === 'coupons' ? '#09090b' : 'rgba(255,255,255,0.65)'}
              size={16}
            />
            <Text style={[styles.tabText, tab === 'coupons' && styles.tabTextActive]}>
              Coupons
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'real' && styles.tabBtnActive]}
            activeOpacity={0.85}
            onPress={() => {
              setTab('real');
              setIsCouponsSearchOpen(false);
            }}
          >
            <CikkaIcon
              name="ShoppingBag"
              color={tab === 'real' ? '#09090b' : 'rgba(255,255,255,0.65)'}
              size={16}
            />
            <Text style={[styles.tabText, tab === 'real' && styles.tabTextActive]}>
              Products
            </Text>
          </TouchableOpacity>
        </View>
        {tab === 'real' && (
          <View style={styles.searchWrap}>
            <View style={styles.searchIconWrap}>
              <CikkaIcon name="Search" color="#94A3B8" size={18} />
            </View>
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Redeem for ..."
              placeholderTextColor="#94A3B8"
            />
          </View>
        )}

        {/* 4. Horizontal Category Filter Chips */}
        {tab === 'real' && (
          <View style={styles.categoriesBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
              {CATEGORIES.map((cat) => {
                const isActiveCat = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catPill, isActiveCat && styles.catPillActive]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={[styles.catPillText, isActiveCat && styles.catPillTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* 5. Tab Content Body */}
      {tab === 'real' ? (
        <View style={styles.flashListContainer}>
          <FlashList
            data={filteredProducts}
            renderItem={renderProductItem}
            keyExtractor={keyExtractor}
            numColumns={2}
            contentContainerStyle={styles.flashListContent}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={refresh}
            onScroll={onScrollHandler}
            scrollEventThrottle={16}
            onScrollEndDrag={onScrollEndHandler}
            onMomentumScrollEnd={onScrollEndHandler}
          />
        </View>
      ) : (
        /* Inline Hubble Money Coupons Section */
        <View style={styles.couponsTabWrap}>
          <HubbleCouponsSection
            userPhone={user?.phone || ''}
            userName={user?.name || ''}
            userEmail={user?.email || ''}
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

  stickyHeader: { backgroundColor: '#050408', paddingHorizontal: 20, paddingTop: 48, paddingBottom: 0 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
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
  headerCoinIcon: {
    width: 15,
    height: 15,
    marginRight: -2,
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

  /* Sleek Floating Pill Segment matching Image 2 */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 999,
    padding: 3.5,
    marginBottom: 10,
    height: 46,
    borderWidth: 0,
    borderColor: 'transparent',
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)' } as any) : {}),
  },
  tabText: {
    fontSize: 14,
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
  /* Category Filter Pills Row (matching Image 1) */
  categoriesBar: {
    marginTop: 10,
    marginHorizontal: -20,
    paddingBottom: 10,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#1E1730',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  catPillActive: {
    backgroundColor: '#D1D5DB',
    borderColor: '#D1D5DB',
  },
  catPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  catPillTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },

  flashListContainer: {
    flex: 1,
  },
  flashListContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 110,
  },

  /* Reference Image 1 2-Column Product Card */
  referenceProductCard: {
    width: '100%',
    backgroundColor: '#120E1C',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  cardImageArea: {
    height: 165,
    backgroundColor: '#1C152B',
    position: 'relative',
  },
  cardBottomMeta: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: '#120E1C',
  },
  cardMetaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  cardBrandText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    flex: 1,
  },
  cardRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardRatingText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 18,
  },
  cardPointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardPointsText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#C084FC',
  },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15131E',
    borderRadius: 16,
    borderWidth: 0,
    borderColor: 'transparent',
    paddingHorizontal: 16,
    height: 44,
    marginTop: 0,
    ...(Platform.OS === 'web'
      ? ({
          outline: 'none',
          outlineStyle: 'none',
          boxShadow: 'none',
        } as any)
      : {}),
  },
  searchIconWrap: {
    marginRight: 10,
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({
          outline: 'none',
          outlineStyle: 'none',
          outlineWidth: 0,
          boxShadow: 'none',
        } as any)
      : {}),
  },
});

