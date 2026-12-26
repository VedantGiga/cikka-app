import { CikkaIcon } from '@/components/CikkaComponents';
import { SmartSearchTicker } from '@/components/common/SmartSearchTicker';
import { HubbleCouponsSection } from '@/components/HubbleCouponsSection';
import { RewardStoreAdCarousel } from '@/components/rewards/RewardStoreAdCarousel';
import { HoldableCard } from '@/components/mall/HoldableCard';
import MallShareModal from '@/components/mall/MallShareModal';
import { ProductHoldPreviewModal, type OriginLayout } from '@/components/mall/ProductHoldPreviewModal';
import { useAuth } from '@/context/AuthContext';
import { useRewardCart } from '@/context/RewardCartContext';
import { useWallet } from '@/context/WalletContext';
import { getRedemptionPointsForPrice, isSpecialSellerProduct } from '@/data/mallCatalog';
import { useMallProducts } from '@/hooks/useMallProducts';
import { HubbleAppService } from '@/services/hubbleService';
import { isDbProductId } from '@/services/mallPricing';
import '@/utils/applyGlobalFont';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useMemo, useRef, useState, useTransition } from 'react';
import {
  Animated,
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useNavScrollHandlers } from '../context/NavVisibilityContext';

const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');
const CASHBACK_NOTE_IMAGE = require('../../assets/images/cashback-note.png');

type RewardTab = 'coupons' | 'real';

const REWARD_PRODUCTS_SEARCH_ITEMS = [
  'iPhone...',
  'MacBook...',
  'AirPods...',
  'Luxury...',
  'Watches...',
  'Gold...',
  'Electronics...',
  'Vouchers...',
];

const normalizeRewardTab = (rawTab?: any): RewardTab => {
  if (!rawTab) return 'coupons';
  const val = String(rawTab).toLowerCase().trim();
  if (val === 'real' || val === 'products' || val === 'real-products' || val === 'product') {
    return 'real';
  }
  return 'coupons';
};

const CATEGORIES = ['Fashion', 'Cosmetic', 'Bags', 'Footwear'];

export interface RewardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
  isActive?: boolean;
}

interface RewardProductCardProps {
  item: any;
  onPress: (item: any) => void;
  onHold: (item: any, origin: OriginLayout | null) => void;
  onShare: (item: any) => void;
  index: number;
  columns?: number;
  isTablet?: boolean;
  rScale?: number;
}

const RewardProductCard = React.memo(({
  item,
  onPress,
  onHold,
  onShare,
  index,
  columns = 2,
  isTablet = false,
  rScale = 1,
}: RewardProductCardProps) => {
  const isLeft = index % columns === 0;
  const isRight = index % columns === columns - 1;
  return (
    <View
      style={{
        flex: 1,
        paddingLeft: columns === 2 ? (isLeft ? 0 : 6) : (isLeft ? 0 : 6),
        paddingRight: columns === 2 ? (isLeft ? 6 : 0) : (isRight ? 0 : 6),
        marginBottom: isTablet ? 16 : 12,
      }}
    >
      <View style={{ position: 'relative' }}>
        <HoldableCard
          style={[
            styles.referenceProductCard,
            isTablet && { borderRadius: Math.round(20 * rScale) },
          ]}
          onPress={() => onPress(item)}
          onHold={(origin) => onHold(item, origin)}
        >
          <View style={[styles.cardImageArea, isTablet && { height: Math.round(150 * rScale) }]}>
            <Image
              source={{ uri: item.image }}
              recyclingKey={String(item.id)}
              style={StyleSheet.absoluteFillObject}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
            />
          </View>

          <View style={[styles.cardBottomMeta, isTablet && { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 16 }]}>
            <View style={styles.cardMetaTopRow}>
              <Text style={[styles.cardBrandText, isTablet && { fontSize: Math.round(10 * rScale) }]} numberOfLines={1}>{item.cat}</Text>
              <View style={[styles.cardRatingPill, !item.rating && { display: 'none' }]}>
                <CikkaIcon name="Star" color="#FBBF24" size={isTablet ? 13 : 11} />
                <Text style={[styles.cardRatingText, isTablet && { fontSize: Math.round(10.5 * rScale) }]}>{item.rating}</Text>
              </View>
            </View>

            <Text style={[styles.cardTitleText, isTablet && { fontSize: Math.round(13 * rScale), lineHeight: Math.round(18 * rScale) }]} numberOfLines={1}>
              {item.shortTitle || item.title}
            </Text>

            <View style={styles.cardPointsRow}>
              <Image
                source={CI_COIN_IMAGE}
                style={{ width: isTablet ? 16 : 13, height: isTablet ? 16 : 13, marginRight: 5 }}
                contentFit="contain"
              />
              <Text style={[styles.cardPointsText, isTablet && { fontSize: Math.round(13 * rScale) }]}>{item.pts}</Text>
            </View>
          </View>
        </HoldableCard>
      </View>
    </View>
  );
});

export default function RewardsScreen({ onNavigate, data, isActive = true }: RewardsScreenProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const rScale = isTablet
    ? Math.min(1.26, Math.max(1.16, Math.min(winWidth, winHeight) / 620))
    : 1;
  const productColumns = isTablet ? 5 : 2;
  const { user } = useAuth();
  const { wallet, refreshWallet } = useWallet();
  const { cartItem, cartCount } = useRewardCart();
  const [tab, setTab] = useState<RewardTab>(() => normalizeRewardTab(data?.tab));
  const [selectedCategory, setSelectedCategory] = useState<string>('Fashion');
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<TextInput>(null);
  const rewardsTickerOpacity = useState(() => new Animated.Value(search ? 0 : 1))[0];
  const [isCouponsSearchOpen, setIsCouponsSearchOpen] = useState(false);
  const [, startTransition] = useTransition();

  // Auto-dismiss keyboard, blur search input, and restore placeholder ticker when tab becomes inactive
  React.useEffect(() => {
    if (isActive) {
      refreshWallet();
    } else {
      Keyboard.dismiss();
      searchInputRef.current?.blur();
      setIsSearchFocused(false);
      setIsCouponsSearchOpen(false);
      if (!search) {
        rewardsTickerOpacity.setValue(1);
      }
    }
  }, [isActive, search, rewardsTickerOpacity]);

  // Reset search state on sub-tab switch ('coupons' <-> 'real')
  React.useEffect(() => {
    Keyboard.dismiss();
    searchInputRef.current?.blur();
    setIsSearchFocused(false);
    setIsCouponsSearchOpen(false);
    if (!search) {
      rewardsTickerOpacity.setValue(1);
    }
  }, [tab, search, rewardsTickerOpacity]);
  const [shareItem, setShareItem] = useState<any | null>(null);
  const [previewProduct, setPreviewProduct] = useState<any | null>(null);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [originLayout, setOriginLayout] = useState<OriginLayout | null>(null);

  const handleHoldProduct = useCallback((product: any, origin: OriginLayout | null) => {
    setPreviewProduct(product);
    setOriginLayout(origin);
    setIsPreviewVisible(true);
  }, []);

  const handleClosePreview = useCallback(() => {
    setIsPreviewVisible(false);
    setPreviewProduct(null);
    setOriginLayout(null);
  }, []);

  const handleCouponOrderSuccess = useCallback(() => {
    refreshWallet().catch(() => { });
  }, [refreshWallet]);

  const { onScrollHandler, onScrollEndHandler } = useNavScrollHandlers();
  const { products: mallProducts, refreshing, refresh } = useMallProducts();

  const combinedProducts = useMemo(() => {
    const liveRewards = (mallProducts || []).map((p) => {
      // Dual Calculator Mode 1: P = ceil( 6 * (1 - c) * V )
      const isSpecial = isSpecialSellerProduct(p);
      const points = getRedemptionPointsForPrice(p.price, isSpecial);
      return {
        id: p.id,
        cat: (p.category || p.brand || 'EXCLUSIVE').toUpperCase(),
        brand: p.brand || 'Cikka Mall',
        title: p.title,
        shortTitle: p.title.length > 22 ? p.title.slice(0, 20) + '...' : p.title,
        pts: `${points.toLocaleString('en-IN')} Pts`,
        ptsNum: points,
        mrpPrice: p.price,
        isSpecialSeller: isSpecial,
        rating: Number(p.reviews) > 0 ? p.rating || 0 : 0,
        desc: p.description || '',
        image: p.image,
        images: p.images && p.images.length > 0 ? p.images : [p.image],
        colors:
          p.colors && p.colors.length > 0
            ? p.colors.map((c) => ({ name: c, hex: '#18181B' }))
            : [{ name: 'Default', hex: '#000000' }],
        sizes: p.sizes || ['Standard'],
        // Backend variant ids, so the redemption can name the chosen size / colour
        variants: p.variants,
        isRealProduct: true,
      };
    });

    // Only live database products can be redeemed (initiate-redemption needs a DB productId).
    // The old static demo items (ids 1–4) are no longer listed: the server answers 404 for them.
    return liveRewards.filter((p) => isDbProductId(p.id));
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

  const handleProductShare = useCallback((item: any) => {
    setShareItem(item);
  }, []);

  const renderProductItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <RewardProductCard
        item={item}
        onPress={handleProductPress}
        onHold={handleHoldProduct}
        onShare={handleProductShare}
        index={index}
        columns={productColumns}
        isTablet={isTablet}
        rScale={rScale}
      />
    ),
    [handleProductPress, handleHoldProduct, handleProductShare, productColumns, isTablet, rScale]
  );

  const keyExtractor = useCallback((item: any) => String(item.id), []);

  const listHeaderElement = useMemo(
    () => (
      <View style={styles.productListHeader}>
        <RewardStoreAdCarousel
          onNavigate={onNavigate}
          style={styles.adCarouselContainer}
          isActive={isActive}
        />
        <View style={[styles.trendingHeaderRow, isTablet && { marginBottom: 16, marginTop: 8 }]}>
          <Text style={[styles.trendingTitle, isTablet && { fontSize: Math.round(18 * rScale) }]}>Trending Offers</Text>
          <Text style={[styles.trendingSubtitle, isTablet && { fontSize: Math.round(12 * rScale), marginTop: 4 }]}>Most popular rewards to redeem</Text>
        </View>
      </View>
    ),
    [isActive, onNavigate, isTablet, rScale]
  );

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

  const isBlueCouponsTheme = tab === 'coupons' && !isCouponsSearchOpen;

  return (
    <View style={[styles.container, isBlueCouponsTheme && { backgroundColor: '#33A1EE' }, tab === 'coupons' && isCouponsSearchOpen && { backgroundColor: '#090810' }]}>
      {isBlueCouponsTheme && (
        <LinearGradient
          colors={['#33A1EE', '#6FBDF5', '#B2D9FA', '#62B2ED', '#39A0ED']}
          locations={[0, 0.16, 0.36, 0.76, 1]}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      )}
      {/* 1. Fixed Executive Header (Shown on Products tab or dark search overlay) */}
      {!isBlueCouponsTheme && (
      <View
        style={[
          styles.stickyHeader,
          tab === 'coupons' && isCouponsSearchOpen && { backgroundColor: '#090810', paddingBottom: 8 },
          isTablet && { paddingHorizontal: 28, paddingTop: 48 },
        ]}
      >
        <View style={[styles.headerRow, isTablet && { marginBottom: 14 }]}>
          <Text style={[styles.headerTitle, isTablet && { fontSize: Math.round(24 * rScale) }]}>Reward Store</Text>
          <View style={styles.headerRightGroup}>
            <TouchableOpacity
              style={[
                styles.balanceSummaryWrap,
                isTablet && { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
              ]}
              activeOpacity={0.8}
              onPress={() => onNavigate?.('wallet')}
            >
              <Image
                source={CASHBACK_NOTE_IMAGE}
                style={[styles.headerCashbackIcon, isTablet && { width: Math.round(22 * rScale), height: Math.round(11 * rScale) }]}
                contentFit="contain"
              />
              <Text style={[styles.headerBalanceRupee, isTablet && { fontSize: Math.round(13 * rScale) }]}>₹ {Math.round(wallet.cashRupees + (wallet.heldCashRupees || 0))}</Text>
              <Text style={[styles.headerDot, isTablet && { fontSize: Math.round(13 * rScale) }]}>•</Text>
              <Image
                source={CI_COIN_IMAGE}
                style={[styles.headerCoinIcon, isTablet && { width: Math.round(15 * rScale), height: Math.round(15 * rScale) }]}
                contentFit="contain"
              />
              <Text style={[styles.headerBalancePoints, isTablet && { fontSize: Math.round(13 * rScale) }]}>{(wallet.ciPoints + (wallet.heldPoints || 0)).toLocaleString()}</Text>
            </TouchableOpacity>
          </View>
        </View>

          {/* 2. Sleek Floating Segment Switcher (Coupons / Products) with C-Cart on the same horizontal line */}
          <View style={[styles.tabBarRow, isTablet && { gap: 14, marginBottom: 10 }]}>
            <View
              style={[
                styles.tabBar,
                isTablet && { height: Math.round(44 * rScale), padding: 4 },
              ]}
            >
              <TouchableOpacity
                style={[styles.tabBtn, tab === 'coupons' && styles.tabBtnActive]}
                activeOpacity={0.85}
                onPress={() => {
                  startTransition(() => {
                    setTab('coupons');
                    setIsCouponsSearchOpen(false);
                  });
                }}
              >
                <CikkaIcon
                  name="Gift"
                  color={tab === 'coupons' ? '#09090b' : 'rgba(255,255,255,0.88)'}
                  size={isTablet ? Math.round(16 * rScale) : 16}
                />
                <Text
                  style={[
                    styles.tabText,
                    isTablet && { fontSize: Math.round(14 * rScale) },
                    tab === 'coupons' && styles.tabTextActive,
                  ]}
                >
                  Coupons
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, tab === 'real' && styles.tabBtnActive]}
                activeOpacity={0.85}
                onPress={() => {
                  startTransition(() => {
                    setTab('real');
                    setIsCouponsSearchOpen(false);
                  });
                }}
              >
                <CikkaIcon
                  name="ShoppingBag"
                  color={tab === 'real' ? '#09090b' : 'rgba(255,255,255,0.9)'}
                  size={isTablet ? Math.round(16 * rScale) : 16}
                />
                <Text
                  style={[
                    styles.tabText,
                    isTablet && { fontSize: Math.round(14 * rScale) },
                    tab === 'real' && styles.tabTextActive,
                  ]}
                >
                  Products
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.cartBtn,
                isTablet && {
                  width: Math.round(44 * rScale),
                  height: Math.round(44 * rScale),
                  borderRadius: Math.round(22 * rScale),
                },
              ]}
              activeOpacity={0.85}
              onPress={() =>
                onNavigate?.(
                  'reward-checkout',
                  cartItem ? { item: JSON.stringify(cartItem) } : undefined
                )
              }
            >
              <CikkaIcon name="ShoppingBag" color="#FFFFFF" size={isTablet ? Math.round(17 * rScale) : 17} />
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          {tab === 'real' && (
            <View style={[styles.searchWrap, isTablet && { height: Math.round(44 * rScale), borderRadius: 20, paddingHorizontal: 18 }]}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  rewardsTickerOpacity.setValue(0);
                  setIsSearchFocused(true);
                  searchInputRef.current?.focus();
                }}
                style={styles.searchIconWrap}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <CikkaIcon name="Search" color="#94A3B8" size={isTablet ? Math.round(18 * rScale) : 18} />
              </TouchableOpacity>

              <Pressable
                style={{ flex: 1, height: '100%', justifyContent: 'center', position: 'relative' }}
                onPress={() => {
                  rewardsTickerOpacity.setValue(0);
                  setIsSearchFocused(true);
                  searchInputRef.current?.focus();
                }}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFillObject,
                    {
                      opacity: rewardsTickerOpacity,
                      display: isSearchFocused || !!search ? 'none' : 'flex',
                    },
                  ]}
                >
                  <SmartSearchTicker
                    prefix="Redeem for "
                    items={REWARD_PRODUCTS_SEARCH_ITEMS}
                    isActive={isActive && tab === 'real' && !isSearchFocused && !search}
                    prefixStyle={{ color: '#94A3B8', fontSize: isTablet ? Math.round(14 * rScale) : 14, fontFamily: 'Inter-Medium', fontWeight: '500' }}
                    wordStyle={{ color: '#94A3B8', fontSize: isTablet ? Math.round(14 * rScale) : 14, fontFamily: 'Inter-Medium', fontWeight: '500' }}
                  />
                </Animated.View>

                <TextInput
                  ref={searchInputRef}
                  style={[styles.searchInput, isTablet && { fontSize: Math.round(14 * rScale) }]}
                  value={search}
                  onChangeText={(text) => {
                    setSearch(text);
                    if (text) rewardsTickerOpacity.setValue(0);
                  }}
                  onTouchStart={() => {
                    rewardsTickerOpacity.setValue(0);
                    setIsSearchFocused(true);
                  }}
                  onFocus={() => {
                    if (!isActive || tab !== 'real') {
                      searchInputRef.current?.blur();
                      return;
                    }
                    rewardsTickerOpacity.setValue(0);
                    setIsSearchFocused(true);
                  }}
                  onBlur={() => {
                    setIsSearchFocused(false);
                    if (!search) {
                      Animated.timing(rewardsTickerOpacity, {
                        toValue: 1,
                        duration: 150,
                        useNativeDriver: true,
                      }).start();
                    }
                  }}
                  cursorColor="#7C3AED"
                  selectionColor="rgba(124, 58, 237, 0.25)"
                />
              </Pressable>
            </View>
          )}

          {/* 4. Horizontal Category Filter Chips */}
          {tab === 'real' && (
            <View style={[styles.categoriesBar, isTablet && { marginHorizontal: -28, marginTop: 14, paddingBottom: 14 }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.categoriesScroll, isTablet && { paddingHorizontal: 28, gap: 10 }]}
              >
                {CATEGORIES.map((cat) => {
                  const isActiveCat = selectedCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catPill,
                        isTablet && { paddingHorizontal: 22, paddingVertical: 10 },
                        isActiveCat && styles.catPillActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.catPillText,
                          isTablet && { fontSize: Math.round(12.5 * rScale) },
                          isActiveCat && styles.catPillTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>
      )}

        {/* 5. Tab Content Body */}
        <View style={tab !== 'real' ? styles.tabHidden : styles.flashListContainer}>
            <FlashList
              key={`rewards-products-${productColumns}`}
              data={filteredProducts}
              renderItem={renderProductItem}
              keyExtractor={keyExtractor}
              numColumns={productColumns}
              drawDistance={450}
              removeClippedSubviews={Platform.OS === 'android'}
              contentContainerStyle={
                isTablet
                  ? { ...styles.flashListContent, paddingHorizontal: 28, paddingTop: 12, paddingBottom: 130 }
                  : styles.flashListContent
              }
              showsVerticalScrollIndicator={false}
              refreshing={refreshing}
              onRefresh={refresh}
              onScroll={onScrollHandler}
              scrollEventThrottle={32}
              onScrollEndDrag={onScrollEndHandler}
              onMomentumScrollEnd={onScrollEndHandler}
              ListHeaderComponent={listHeaderElement}
              ListEmptyComponent={
                <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 24 }}>
                  <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, textAlign: 'center' }}>
                    {refreshing ? 'Loading rewards…' : 'No rewards available right now. Pull down to refresh.'}
                  </Text>
                </View>
              }
            />
        </View>
        {/* Inline Hubble Money Coupons Section */}
        <View style={tab !== 'coupons' ? styles.tabHidden : styles.couponsTabWrap}>
            <HubbleCouponsSection
              userPhone={user?.phone || ''}
              userName={user?.name || ''}
              userEmail={user?.email || ''}
              onNavigate={onNavigate}
              isActive={isActive && tab === 'coupons'}
              initialBrandId={data?.brandId ? String(data.brandId) : undefined}
              initialBrand={data?.brand && typeof data.brand === 'object' ? data.brand : undefined}
              initialBrandNonce={data?.openNonce ?? data?._ts}
              onSearchOpenChange={setIsCouponsSearchOpen}
              onOrderSuccess={handleCouponOrderSuccess}
            />
        </View>

        <MallShareModal
          visible={!!shareItem}
          product={
            shareItem
              ? ({
                id: shareItem.id,
                title: shareItem.title,
                brand: shareItem.brand || shareItem.cat,
                price: shareItem.mrpPrice || shareItem.price || 0,
                image: shareItem.image || shareItem.images?.[0],
                pts: shareItem.pts,
                ptsNum: shareItem.ptsNum,
                isSpecialSeller: shareItem.isSpecialSeller,
              } as any)
              : null
          }
          isRewardStore={true}
          onClose={() => setShareItem(null)}
        />

        {/* ── HOLD / LONG-PRESS POP-UP PREVIEW FOR REWARD PRODUCTS (BG #120E1C) ── */}
        <ProductHoldPreviewModal
          visible={isPreviewVisible}
          product={previewProduct}
          originLayout={originLayout}
          onClose={handleClosePreview}
          isRewardStore={true}
          onPressProduct={handleProductPress}
        />
      </View>
      );
}

      const styles = StyleSheet.create({
        container: {flex: 1, backgroundColor: '#050408' },
      scroll: {flex: 1 },
      scrollContent: {paddingBottom: 88 },

      stickyHeader: {backgroundColor: '#050408', paddingHorizontal: 20, paddingTop: 48, paddingBottom: 0 },
      headerRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
      headerTitle: {fontSize: 24, fontWeight: '900', color: '#ffffff', letterSpacing: -0.5 },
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
      headerCashbackIcon: {
        width: 22,
      height: 11,
      marginRight: -1,
  },
      headerCoinIcon: {
        width: 15,
      height: 15,
      marginRight: -2,
  },
      tabBarRow: {
        flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 10,
  },
      cartBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
  },
      cartBadge: {
        position: 'absolute',
      top: -2,
      right: -2,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: '#A855F7',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
  },
      cartBadgeText: {
        color: '#FFFFFF',
      fontSize: 9.5,
      fontWeight: '900',
  },

      /* Sleek Floating Pill Segment matching Image 2 */
      tabBar: {
        flex: 1,
      flexDirection: 'row',
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderRadius: 999,
      padding: 3.5,
      height: 44,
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
      shadowOffset: {width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 5,
      elevation: 3,
      ...(Platform.OS === 'web' ? ({boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)' } as any) : { }),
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
      paddingBottom: 0,
  },

      tabHidden: {
        display: 'none',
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
      shadowOffset: {width: 0, height: 8 },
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
        width: '48%',
      backgroundColor: '#0f0c18',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.08)',
      borderRadius: 20,
      overflow: 'hidden',
      marginBottom: 12,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 6 },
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
      productListHeader: {
        marginBottom: 8,
  },
      adCarouselContainer: {
        width: '100%',
      marginBottom: 16,
      marginTop: 2,
  },
      trendingHeaderRow: {
        marginBottom: 12,
      marginTop: 4,
  },
      trendingTitle: {
        fontSize: 18,
      fontWeight: '800',
      color: '#FFFFFF',
      letterSpacing: -0.3,
  },
      trendingSubtitle: {
        fontSize: 12,
      color: 'rgba(255, 255, 255, 0.55)',
      marginTop: 2,
      fontWeight: '500',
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
      shadowOffset: {width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 10,
      elevation: 4,
  },
      cardImageArea: {
        height: 165,
      backgroundColor: '#1C152B',
      position: 'relative',
  },
      cardShareBtn: {
        position: 'absolute',
      top: 10,
      right: 10,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: 'rgba(15, 12, 22, 0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.16)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 25,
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
      : { }),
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
      : { }),
  },
});

