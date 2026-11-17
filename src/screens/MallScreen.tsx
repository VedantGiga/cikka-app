import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Pressable,
  ScrollView,
  TextInput,
  Keyboard,
  Dimensions,
  Animated,
  Platform,
  StatusBar,
  Modal,
  Share,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Vibration,
  Easing,
  InteractionManager,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Svg, { Path, Line, Circle, Polyline, Rect } from 'react-native-svg';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing as ReanimatedEasing,
} from 'react-native-reanimated';
import { useResponsive } from '../hooks/useResponsive';
import { useNavScrollHandlers } from '../context/NavVisibilityContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import { HoldableCard } from '@/components/mall/HoldableCard';
import MallShareModal from '@/components/mall/MallShareModal';
import { MallSkeleton } from '@/components/mall/MallSkeleton';
import { ProductHoldPreviewModal, type OriginLayout } from '@/components/mall/ProductHoldPreviewModal';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useMallProducts } from '@/hooks/useMallProducts';
import { SmartSearchTicker } from '../components/common/SmartSearchTicker';

import {
  BAG_BRANDS,
  BAG_ESSENTIALS,
  BANNERS,
  BEAUTY_BRANDS,
  BEAUTY_ESSENTIALS,
  CATEGORY_ITEMS,
  CategoryPillItem,
  CuratedBrandPartner,
  CuratedEssentialItem,
  FASHION_BRANDS,
  FASHION_ESSENTIALS,
  MALL_PRODUCTS,
  MALL_SMART_SEARCH_ITEMS,
  MallProduct,
  PERFUME_BRANDS,
  PERFUME_ESSENTIALS,
  SEARCH_BRANDS,
  SHOES_BRANDS,
  SHOES_ESSENTIALS,
  SearchBrandItem,
  TRENDING_PRODUCTS,
  TRENDY_PICKS,
  getCIPointsForPrice,
  getProductDiscount,
  isSpecialSellerProduct,
} from '@/data/mallCatalog';

export {
  BAG_BRANDS,
  BAG_ESSENTIALS, BANNERS, BEAUTY_BRANDS,
  BEAUTY_ESSENTIALS, CATEGORY_ITEMS, CategoryPillItem, CuratedBrandPartner,
  CuratedEssentialItem, FASHION_BRANDS,
  FASHION_ESSENTIALS, MALL_PRODUCTS, MALL_SMART_SEARCH_ITEMS, MallProduct, PERFUME_BRANDS,
  PERFUME_ESSENTIALS, SEARCH_BRANDS, SHOES_BRANDS,
  SHOES_ESSENTIALS, SearchBrandItem, TRENDING_PRODUCTS,
  TRENDY_PICKS, getCIPointsForPrice
};

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onSelectTab?: (tab: string) => void;
  onBack?: () => void;
  isActive?: boolean;
  data?: any;
}

export type MallSortOption = 'popularity' | 'price_low_high' | 'price_high_low' | 'highest_rated';

export const MALL_SORT_OPTIONS: { id: MallSortOption; label: string }[] = [
  { id: 'popularity', label: 'Popularity' },
  { id: 'price_low_high', label: 'Price: Low to High' },
  { id: 'price_high_low', label: 'Price: High to Low' },
  { id: 'highest_rated', label: 'Highest Rated' },
];

/**
 * Isolated, high-performance smart search ticker using continuous native reel mechanism.
 * Zero state updates during rotation = ZERO re-renders and silky smooth 60fps transitions.
 */
const MallSmartSearchTicker = React.memo(({ isActive }: { isActive: boolean }) => (
  <SmartSearchTicker
    prefix="search by "
    items={MALL_SMART_SEARCH_ITEMS}
    isActive={isActive}
  />
));

/* ── CURATED CATEGORY STRIPE THEMES (Hoisted to avoid re-creation on render) ── */
const CATEGORY_STRIPE_THEMES: Record<string, {
  bgGradient: [string, string];
  cardBg: string;
  cardBorder: string;
  accentColor: string;
  productsBg: string;
}> = {
  beauty: {
    bgGradient: ['#1e0a24', '#0d0414'],
    cardBg: '#1f0d26',
    cardBorder: 'rgba(244, 114, 182, 0.25)',
    accentColor: '#f472b6',
    productsBg: '#FCE7F3', // richer, darker rose blush tint (pink-100)
  },
  fashion: {
    bgGradient: ['#0c1533', '#050a1a'],
    cardBg: '#111b3d',
    cardBorder: 'rgba(96, 165, 250, 0.25)',
    accentColor: '#60a5fa',
    productsBg: '#DBEAFE', // richer, darker sky blue tint (blue-100)
  },
  bags: {
    bgGradient: ['#241506', '#0e0802'],
    cardBg: '#2a1a08',
    cardBorder: 'rgba(251, 191, 36, 0.25)',
    accentColor: '#fbbf24',
    productsBg: '#FEF3C7', // richer, darker warm amber tint (amber-100)
  },
  shoeswear: {
    bgGradient: ['#072119', '#030f0b'],
    cardBg: '#0c2e23',
    cardBorder: 'rgba(52, 211, 153, 0.25)',
    accentColor: '#34d399',
    productsBg: '#D1FAE5', // richer, darker emerald mint tint (emerald-100)
  },
  perfumes: {
    bgGradient: ['#1a0930', '#0a0314'],
    cardBg: '#220e3d',
    cardBorder: 'rgba(192, 132, 252, 0.25)',
    accentColor: '#c084fc',
    productsBg: '#F3E8FF', // richer, darker royal lilac tint (purple-100)
  },
};

const chunkProductsInPairs = <T,>(items: T[]): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    chunks.push(items.slice(i, i + 2));
  }
  return chunks;
};

/* ── MEMOIZED 2-COLUMN STANDARD PRODUCT CARD ── */
interface MemoizedMallProductCardProps {
  product: MallProduct;
  isFav: boolean;
  onPress: (p: MallProduct) => void;
  onHold: (p: MallProduct, origin: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onShare?: (p: MallProduct) => void;
}

const MemoizedMallProductCard = React.memo(({
  product,
  isFav,
  onPress,
  onHold,
  onToggleWishlist,
  onShare,
}: MemoizedMallProductCardProps) => {
  const isSpecial = isSpecialSellerProduct(product);
  const ciPts = getCIPointsForPrice(product.price, 1, isSpecial);

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <HoldableCard
        style={styles.cardContainer}
        onPress={() => onPress(product)}
        onHold={(origin) => onHold(product, origin)}
      >
        <View style={styles.cardImageWrap}>
          <Image
            source={{ uri: product.image }}
            style={styles.cardImage}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        </View>

        <View style={styles.cardInfoWrap}>
          <View style={styles.cardBrandRow}>
            <Text style={styles.cardBrandText} numberOfLines={1}>
              {product.brand?.toUpperCase() || 'OFFICIAL'}
            </Text>
            <View style={styles.cardRatingWrap}>
              <Text style={styles.cardStar}>★</Text>
              <Text style={styles.cardRatingScore}>{product.rating ? product.rating.toFixed(1) : '4.9'}</Text>
            </View>
          </View>

          <Text style={styles.cardTitle} numberOfLines={1}>
            {product.title}
          </Text>

          <View style={styles.cardPriceRow}>
            <Text style={styles.cardPriceText}>
              ₹{product.price.toLocaleString('en-IN')}
            </Text>
            <View style={styles.cardPointsBadge}>
              <Text style={styles.cardPointsBadgeText}>
                +{ciPts}
              </Text>
            </View>
          </View>
        </View>
      </HoldableCard>

      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(product.id)}
        size={17}
        buttonSize={36}
        style={styles.cardHeartBtn}
      />
    </View>
  );
});

/* ── MEMOIZED 2-COLUMN CURATED ESSENTIALS CARD ── */
interface MemoizedCuratedEssentialCardProps {
  item: CuratedEssentialItem;
  isFav: boolean;
  onPress: (p: MallProduct) => void;
  onHold: (p: MallProduct, origin: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onShare?: (p: MallProduct) => void;
}

const MemoizedCuratedEssentialCard = React.memo(({
  item,
  isFav,
  onPress,
  onHold,
  onToggleWishlist,
  onShare,
}: MemoizedCuratedEssentialCardProps) => {
  // All items inside CuratedCategoryGroupSection (the colourful stripes) are colourful zoned products with 25% rewards
  const rewardPts = getCIPointsForPrice(item.price, 1, true);
  const discount = getProductDiscount(item.id, item.title);

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <HoldableCard
        style={[
          styles.cardContainer,
          {
            backgroundColor: '#FFFFFF',
            borderColor: 'rgba(0,0,0,0.06)',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 6,
            elevation: 2,
          },
        ]}
        onPress={() => onPress(item as any)}
        onHold={(origin) => onHold(item as any, origin)}
      >
        <View style={styles.cardImageWrap}>
          <Image
            source={{ uri: item.image }}
            style={styles.cardImage}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>{discount}% OFF</Text>
          </View>
        </View>

        <View style={[styles.cardInfoWrap, { backgroundColor: '#FFFFFF' }]}>
          <View style={styles.cardBrandRow}>
            <Text style={styles.cardBrandText} numberOfLines={1}>
              {item.brand.toUpperCase()}
            </Text>
            <View style={styles.cardRatingWrap}>
              <Text style={styles.cardStar}>★</Text>
              <Text style={styles.cardRatingScore}>
                {item.rating ? item.rating.toFixed(1) : '4.9'}
              </Text>
            </View>
          </View>

          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>

          <View style={styles.cardPriceRow}>
            <Text style={styles.cardPriceText}>₹{item.price.toLocaleString('en-IN')}</Text>
            <View style={styles.cardPointsBadge}>
              <Text style={styles.cardPointsBadgeText}>+{rewardPts}</Text>
            </View>
          </View>
        </View>
      </HoldableCard>

      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(item.id)}
        size={17}
        buttonSize={36}
        style={styles.cardHeartBtn}
      />
    </View>
  );
});

/* ── MEMOIZED TRENDY PICK CARD ── */
interface MemoizedTrendyPickCardProps {
  item: MallProduct;
  isFav: boolean;
  onPress: (p: MallProduct) => void;
  onHold: (p: MallProduct, origin: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onShare?: (p: MallProduct) => void;
}

const MemoizedTrendyPickCard = React.memo(({
  item,
  isFav,
  onPress,
  onHold,
  onToggleWishlist,
  onShare,
}: MemoizedTrendyPickCardProps) => {
  return (
    <View style={{ position: 'relative' }}>
      <HoldableCard
        style={styles.trendyPickCard}
        onPress={() => onPress(item)}
        onHold={(origin) => onHold(item, origin)}
      >
        <View style={styles.trendyPickImgWrap}>
          <Image
            source={{ uri: item.image }}
            style={styles.trendyPickImg}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        </View>
        <View style={styles.trendyPickInfo}>
          <Text style={styles.trendyPickBrand}>{item.brand}</Text>
          <Text style={styles.trendyPickTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.trendyPickPrice}>₹{item.price.toLocaleString('en-IN')}</Text>
        </View>
      </HoldableCard>
      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(item.id)}
        size={15}
        buttonSize={32}
        style={styles.cardHeartBtn}
      />
    </View>
  );
});

/* ── REUSABLE MEMOIZED CURATED CATEGORY GROUP SECTION ── */
interface CuratedCategoryGroupProps {
  sectionTitle: string;
  exploreTitle: string;
  brands: CuratedBrandPartner[];
  essentialsTitle: string;
  essentials: CuratedEssentialItem[];
  categoryId: string;
  isFavorite: (id: string) => boolean;
  onProductPress: (p: MallProduct, bgColor?: string) => void;
  onProductHold: (p: MallProduct, layout: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onProductShare?: (p: MallProduct) => void;
  onCategoryPress: (category: string, brand?: string, bgColor?: string, isSpecial?: boolean, showcaseBrands?: string[]) => void;
}

const CuratedCategoryGroupSection = React.memo(({
  sectionTitle,
  exploreTitle,
  brands,
  essentialsTitle,
  essentials,
  categoryId,
  isFavorite,
  onProductPress,
  onProductHold,
  onToggleWishlist,
  onProductShare,
  onCategoryPress,
}: CuratedCategoryGroupProps) => {
  const sTitle = sectionTitle.toLowerCase();
  let themeKey = 'beauty';
  if (sTitle.includes('fashion')) themeKey = 'fashion';
  else if (sTitle.includes('bag')) themeKey = 'bags';
  else if (sTitle.includes('shoe')) themeKey = 'shoeswear';
  else if (sTitle.includes('perfume')) themeKey = 'perfumes';
  const theme = CATEGORY_STRIPE_THEMES[themeKey] || CATEGORY_STRIPE_THEMES.beauty;
  const brandNames = brands.map((b) => b.name);

  return (
    <View style={styles.curatedGroupSection}>
      {/* Curated Stripe Container with distinctive theme color gradient */}
      <LinearGradient
        colors={theme.bgGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.beautyPartnerSection}
      >
        <View style={styles.beautyPartnerHeaderRow}>
          <Text style={styles.beautyPartnerTitle}>{sectionTitle}</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => onCategoryPress(categoryId, undefined, theme.productsBg, true, brandNames)}>
            <Text style={[styles.beautyPartnerExploreBtn, { color: theme.accentColor }]}>
              {exploreTitle} →
            </Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.beautyPartnerScrollContent}
        >
          {brands.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.beautyBrandCard,
                {
                  backgroundColor: theme.cardBg,
                  borderColor: theme.cardBorder,
                  borderWidth: 1.2,
                },
              ]}
              activeOpacity={0.88}
              onPress={() => onCategoryPress(categoryId, item.name, theme.productsBg, true, brandNames)}
            >
              <View style={styles.beautyBrandImageWrap}>
                <Image
                  source={{ uri: item.image }}
                  style={styles.beautyBrandImg}
                  contentFit="cover"
                  transition={150}
                  cachePolicy="memory-disk"
                />
                <View style={styles.beautyBrandOverlayBadge}>
                  <Text style={styles.beautyBrandOverlayText}>{item.overlayTitle}</Text>
                </View>
              </View>
              <View style={styles.beautyBrandInfo}>
                <Text style={styles.beautyBrandName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.beautyBrandCategory}>{item.category}</Text>
                <Text style={[styles.beautyBrandReward, { color: theme.accentColor }]}>
                  {item.reward}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </LinearGradient>

      {/* Essentials Products Container with 10% theme tint + 90% white background till next strip */}
      <View
        style={[
          styles.curatedProductsSection,
          {
            backgroundColor: theme.productsBg,
          },
        ]}
      >
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{essentialsTitle}</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => onCategoryPress(categoryId, undefined, theme.productsBg, true, brandNames)}>
            <Text style={styles.viewAllBtn}>See All →</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.gridContainer}>
          {chunkProductsInPairs(essentials).map((pair, rowIndex) => (
            <View key={`row-${rowIndex}`} style={styles.gridRow}>
              {pair.map((item) => (
                <MemoizedCuratedEssentialCard
                  key={item.id}
                  item={item}
                  isFav={isFavorite(item.id)}
                  onPress={() => onProductPress(item as any, theme.productsBg)}
                  onHold={onProductHold}
                  onToggleWishlist={onToggleWishlist}
                  onShare={onProductShare}
                />
              ))}
              {pair.length === 1 && (
                <View style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
              )}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
});

/* ── ISOLATED HERO BANNER CAROUSEL COMPONENT ── */
interface MallHeroBannerCarouselProps {
  isActive: boolean;
  appWidth: number;
  bannerAnimatedStyle: any;
  onCategoryPress: (id: string) => void;
}

const MallHeroBannerCarousel = React.memo(({
  isActive,
  appWidth,
  bannerAnimatedStyle,
  onCategoryPress,
}: MallHeroBannerCarouselProps) => {
  const [activeBanner, setActiveBanner] = useState(0);
  const activeBannerRef = useRef(0);
  const bannerScrollRef = useRef<ScrollView>(null);
  const isUserInteractingWithBannerRef = useRef(false);
  const bannerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    activeBannerRef.current = activeBanner;
  }, [activeBanner]);

  const startBannerAutoSlide = useCallback(() => {
    if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
    if (!isActive) return;

    bannerIntervalRef.current = setInterval(() => {
      if (isUserInteractingWithBannerRef.current) return;
      const slideWidth = Math.max(appWidth - 32, 280);
      const nextIdx = (activeBannerRef.current + 1) % BANNERS.length;
      bannerScrollRef.current?.scrollTo({
        x: nextIdx * slideWidth,
        animated: true,
      });
      setActiveBanner(nextIdx);
    }, 3600);
  }, [isActive, appWidth]);

  useEffect(() => {
    startBannerAutoSlide();
    return () => {
      if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
    };
  }, [startBannerAutoSlide]);

  return (
    <Reanimated.View style={bannerAnimatedStyle}>
      <View style={styles.bannerContainer}>
        <ScrollView
          ref={bannerScrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => {
            isUserInteractingWithBannerRef.current = true;
            if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
          }}
          onScrollEndDrag={() => {
            setTimeout(() => {
              isUserInteractingWithBannerRef.current = false;
              startBannerAutoSlide();
            }, 2200);
          }}
          onMomentumScrollEnd={(e) => {
            const slideWidth = Math.max(appWidth - 32, 280);
            const page = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
            setActiveBanner(page);
            isUserInteractingWithBannerRef.current = false;
            startBannerAutoSlide();
          }}
        >
          {BANNERS.map((banner) => (
            <TouchableOpacity
              key={banner.id}
              style={[styles.bannerSlide, { width: appWidth - 32 }]}
              activeOpacity={0.94}
              onPress={() => onCategoryPress(banner.id)}
            >
              <LinearGradient
                colors={banner.gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />

              <Image
                source={{ uri: banner.image }}
                style={styles.bannerWatchImage}
                contentFit="contain"
                transition={150}
                cachePolicy="memory-disk"
              />

              <View style={[styles.bannerBadge, { borderColor: banner.badgeBorderColor }]}>
                <Text style={[styles.bannerBadgeText, { color: banner.badgeTextColor }]}>
                  {banner.badge}
                </Text>
              </View>

              <View style={styles.bannerContent}>
                <Text style={styles.bannerTitle}>
                  {banner.title1}
                  {'\n'}
                  <Text style={{ color: banner.accentColor }}>{banner.titleAccent}</Text>
                </Text>

                <View style={styles.bannerBottomRow}>
                  <TouchableOpacity
                    style={[styles.bannerCtaBtn, { backgroundColor: banner.ctaBgColor }]}
                    activeOpacity={0.85}
                    onPress={() => onCategoryPress(banner.id)}
                  >
                    <Text style={[styles.bannerCtaText, { color: banner.ctaTextColor }]}>
                      {banner.cta}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.bannerSubText}>{banner.sub}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.bannerDotsWrap}>
          {BANNERS.map((_, idx) => (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              onPress={() => {
                const slideWidth = Math.max(appWidth - 32, 280);
                bannerScrollRef.current?.scrollTo({ x: idx * slideWidth, animated: true });
                setActiveBanner(idx);
                startBannerAutoSlide();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <View
                style={[
                  styles.bannerDot,
                  idx === activeBanner && styles.bannerDotActive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Reanimated.View>
  );
});

export default function MallScreen({ onNavigate, onSelectTab, isActive = true, data }: MallScreenProps) {
  const { appWidth, appHeight } = useResponsiveLayout();
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<TextInput>(null);
  const searchTickerOpacity = useRef(new Animated.Value(search ? 0 : 1)).current;

  // Auto-dismiss keyboard, blur search input, and restore placeholder ticker when tab becomes inactive
  useEffect(() => {
    if (!isActive) {
      Keyboard.dismiss();
      searchInputRef.current?.blur();
      setIsSearchFocused(false);
      if (!search) {
        searchTickerOpacity.setValue(1);
      }
    }
  }, [isActive, search, searchTickerOpacity]);

  // Exchange Flow State
  const [exchangeState, setExchangeState] = useState<{
    originalOrderId: string;
    originalOrderTitle?: string;
    originalOrderPrice: number;
    originalOrderImage?: string;
    originalOrderVariant?: string;
  } | null>(null);

  useEffect(() => {
    if (data?.exchangeContext) {
      try {
        const parsed = typeof data.exchangeContext === 'string'
          ? JSON.parse(data.exchangeContext)
          : data.exchangeContext;
        if (parsed?.originalOrderId) {
          setExchangeState(parsed);
        }
      } catch (e) {
        console.warn('Failed to parse exchangeContext:', e);
      }
    }
  }, [data?.exchangeContext]);

  // Filter Dropdown state (matching reference image)
  const filterBtnRef = useRef<View>(null);
  const [isSortDropdownVisible, setIsSortDropdownVisible] = useState(false);
  const [sortBy, setSortBy] = useState<MallSortOption>('popularity');
  const [dropdownCoords, setDropdownCoords] = useState<{ top: number; right: number }>({
    top: 135,
    right: 16,
  });

  // Zero-latency instant toggle
  const toggleFilterDropdown = useCallback(() => {
    if (isSortDropdownVisible) {
      setIsSortDropdownVisible(false);
      return;
    }
    // Instant open with zero delay
    setIsSortDropdownVisible(true);

    if (filterBtnRef.current?.measureInWindow) {
      filterBtnRef.current.measureInWindow((x, y, width, height) => {
        if (y !== undefined && height !== undefined && y > 0) {
          const windowWidth = Dimensions.get('window').width;
          const rightOffset = Math.max(16, windowWidth - (x + width));
          setDropdownCoords({
            top: y + height + 6,
            right: rightOffset,
          });
        }
      });
    }
  }, [isSortDropdownVisible]);

  const {
    products: liveCatalogProducts,
    trendingProducts: liveTrendingProducts,
    loading: isMallLoading,
    error: mallCatalogError,
    refreshing: isMallRefreshing,
    refresh: refreshMallCatalog,
  } = useMallProducts({ autoFetch: true });

  const catalogList = useMemo(() => {
    return liveCatalogProducts && liveCatalogProducts.length > 0 ? liveCatalogProducts : MALL_PRODUCTS;
  }, [liveCatalogProducts]);

  const filteredProducts = useMemo(() => {
    let list: MallProduct[] = [];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = catalogList.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    } else if (sortBy !== 'popularity') {
      list = [...catalogList];
    } else {
      return [];
    }

    if (sortBy === 'price_low_high') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_high_low') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'highest_rated') {
      return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    return list;
  }, [search, sortBy, catalogList]);

  const { wishlist, wishlistCount, isFavorite, toggleWishlist } = useWishlist();
  const { cartCount } = useCart();
  const badgeScaleAnim = useRef(new Animated.Value(1)).current;
  const prevWishlistCount = useRef(wishlistCount);

  const { insets } = useResponsive();
  const { onScrollHandler, onScrollEndHandler } = useNavScrollHandlers();

  // Premium Shimmer Skeleton Loading: Displays a clean 350ms shimmer on initial open,
  // then smoothly cross-fades out and guarantees content is 100% visible.
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const skeletonOpacity = useRef(new Animated.Value(1)).current;
  const hasDismissedSkeletonRef = useRef(false);

  useEffect(() => {
    if (isActive && !hasDismissedSkeletonRef.current) {
      hasDismissedSkeletonRef.current = true;

      // Smooth fade-out after 350ms initial shimmer
      const fadeTimer = setTimeout(() => {
        Animated.timing(skeletonOpacity, {
          toValue: 0,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(() => {
          setIsInitialLoading(false);
        });
      }, 350);

      // Hard fail-safe: Unconditionally unmount skeleton overlay at 500ms
      // so it can NEVER get stuck on screen under any device or Hermes condition
      const failSafeTimer = setTimeout(() => {
        setIsInitialLoading(false);
      }, 500);

      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(failSafeTimer);
      };
    }
  }, [isActive]);

  // Curated category stripes mount immediately with the top fold
  const [isContentExpanded] = useState(true);

  // Smooth 60fps GPU entrance initialized to 1 for instant visibility
  const screenProgress = useSharedValue(1);
  const bannerProgress = useSharedValue(1);
  const catalogProgress = useSharedValue(1);
  const hasAnimatedEntranceRef = useRef(true);

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [{ translateY: (1 - screenProgress.value) * -12 }],
  }));

  const bannerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [
      { translateY: (1 - bannerProgress.value) * 16 },
      { scale: 0.96 + bannerProgress.value * 0.04 },
    ],
  }));

  const categoriesAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [{ translateY: (1 - catalogProgress.value) * 14 }],
  }));

  const catalogAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [{ translateY: (1 - catalogProgress.value) * 16 }],
  }));

  // Hold / Long Press Preview Modal State (Powered by Reanimated on UI thread)
  const [previewProduct, setPreviewProduct] = useState<MallProduct | null>(null);
  const [originLayout, setOriginLayout] = useState<OriginLayout | null>(null);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [shareProduct, setShareProduct] = useState<MallProduct | null>(null);

  const handleProductShare = useCallback((product: MallProduct) => {
    setShareProduct(product);
  }, []);

  // Open Product Details on normal tap
  const handleProductPress = useCallback((product: MallProduct, bgColor?: string) => {
    if (onNavigate) {
      onNavigate('mall-product', {
        id: product.id,
        product: JSON.stringify(product),
        from: 'mall',
        exchangeContext: exchangeState ? JSON.stringify(exchangeState) : undefined,
        bgColor,
      });
    }
  }, [onNavigate, exchangeState]);

  // Trigger Hold / Long Press Pop-up Modal with Origin Measurement
  const handleProductHold = useCallback((product: MallProduct, layout: OriginLayout | null) => {
    setOriginLayout(layout);
    setPreviewProduct(product);
    setIsPreviewVisible(true);
  }, []);

  const handleClosePreview = useCallback(() => {
    setIsPreviewVisible(false);
  }, []);

  const handleCategoryPress = useCallback((category: string, brand?: string, bgColor?: string, isSpecial?: boolean, showcaseBrands?: string[]) => {
    if (onNavigate) {
      const payload: Record<string, any> = { category: category || 'All' };
      if (brand && brand !== 'undefined') payload.brand = brand;
      if (bgColor) payload.bgColor = bgColor;
      if (isSpecial !== undefined) payload.isSpecial = String(isSpecial);
      if (showcaseBrands && showcaseBrands.length > 0) payload.showcaseBrands = showcaseBrands;
      onNavigate('mall-category', payload);
    }
  }, [onNavigate]);

  const handleCartPress = useCallback(() => {
    if (onNavigate) {
      onNavigate('cart');
    }
  }, [onNavigate]);

  const handleWishlistPress = useCallback(() => {
    if (onNavigate) {
      onNavigate('mall-category', { category: 'wishlist' });
    }
  }, [onNavigate]);

  // Brand Logo Renderer
  const renderBrandLogo = (type: string) => {
    switch (type) {
      case 'apple':
        return (
          <Svg width={22} height={26} viewBox="0 0 170 170" fill="#ffffff">
            <Path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.08-7.71-7.94-12.04-14.58-6.19-9.5-11.06-20.17-14.61-32.02-3.56-11.85-5.34-23.01-5.34-33.49 0-14.07 3.52-25.75 10.56-35.03 7.04-9.28 16.03-14.04 26.97-14.28 4.9.12 10.35 1.41 16.36 3.86 6.01 2.45 9.94 3.74 11.78 3.86 1.7.12 5.73-1.25 12.08-4.1 6.35-2.86 11.96-4.09 16.82-3.7 12.44.97 22.25 5.56 29.43 13.78-10.83 6.54-16.14 15.65-15.93 27.34.22 9.09 3.75 16.82 10.59 23.18 6.84 6.36 15.11 10.05 24.81 11.08-2.07 6.42-4.66 13.1-7.78 20.03zM119.22 33.64c0-7.23 2.62-13.9 7.85-20.03 5.23-6.13 11.83-10.15 19.8-12.06.33 1.1.49 2.14.49 3.12 0 7.23-2.72 14.06-8.15 20.48-5.43 6.42-12.05 10.23-19.86 11.44-.09-.98-.13-1.96-.13-2.95z" />
          </Svg>
        );
      case 'nike':
        return (
          <Svg width={28} height={16} viewBox="0 0 24 24" fill="#ffffff">
            <Path d="M21.707 5.293c-.47-.47-1.27-.42-2.12.15-2.52 1.68-6.9 5.37-10.88 9.35-1.92 1.92-3.4 3.75-4.27 5.12-.4.63-.58 1.1-.53 1.34.05.23.28.39.69.4.53.01 1.25-.16 2.14-.54 2.15-.92 5.17-2.92 8.78-5.74 3.73-2.92 6.64-5.83 7.85-7.85.66-1.1.37-1.74-.66-2.23z" />
          </Svg>
        );
      case 'sony':
        return (
          <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>
            SONY
          </Text>
        );
      case 'zara':
        return (
          <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2 }}>
            AERAA
          </Text>
        );
      case 'rayban':
        return (
          <Text style={{ color: '#ffffff', fontSize: 10.5, fontWeight: '900', fontStyle: 'italic' }}>
            Ray•Ban
          </Text>
        );
      case 'samsung':
        return (
          <Text style={{ color: '#ffffff', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8 }}>
            SAMSUNG
          </Text>
        );
      case 'dyson':
        return (
          <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 }}>
            dyson
          </Text>
        );
      case 'lv':
      default:
        return (
          <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '900', letterSpacing: 1 }}>
            LV
          </Text>
        );
    }
  };
  const renderProductGrid = useCallback((items: MallProduct[]) => {
    const pairs = chunkProductsInPairs(items);
    return (
      <View style={styles.gridContainer}>
        {pairs.map((pair, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.gridRow}>
            {pair.map((p) => (
              <MemoizedMallProductCard
                key={p.id}
                product={p}
                isFav={isFavorite(p.id)}
                onPress={handleProductPress}
                onHold={handleProductHold}
                onToggleWishlist={toggleWishlist}
                onShare={handleProductShare}
              />
            ))}
            {pair.length === 1 && (
              <View style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
            )}
          </View>
        ))}
      </View>
    );
  }, [isFavorite, handleProductPress, handleProductHold, toggleWishlist, handleProductShare]);

  const getLiveCategoryEssentials = useCallback(
    (catId: string, fallback: CuratedEssentialItem[], showcaseBrandNames?: string[]): CuratedEssentialItem[] => {
      if (!showcaseBrandNames || showcaseBrandNames.length === 0) {
        return fallback.slice(0, 8);
      }
      const bSet = new Set(showcaseBrandNames.map((b) => b.toLowerCase().trim()));
      const liveMatching = (liveCatalogProducts || []).filter((p) => {
        const pBrand = (p.brand || '').toLowerCase().trim();
        return Array.from(bSet).some((b) => pBrand.includes(b) || (b === 'mac' && pBrand.includes('m · a · c')));
      });

      if (liveMatching.length > 0) {
        const liveMapped = liveMatching.map((p) => ({
          id: p.id,
          rewardBadge: `${p.multiplier || 10}X Points`,
          brand: p.brand,
          title: p.title,
          price: p.price,
          ciText: `Earn +${getCIPointsForPrice(p.price, 1, true)} CI`,
          image: p.image,
          rating: p.rating || 4.9,
          category: p.category,
        }));
        const existingIds = new Set(liveMapped.map((p) => p.id));
        const rest = fallback.filter((f) => !existingIds.has(f.id));
        return [...liveMapped, ...rest].slice(0, 8);
      }

      return fallback.slice(0, 8);
    },
    [liveCatalogProducts]
  );

  return (
    <View style={styles.screenContainer}>
      {isActive && <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />}

      {/* Main Catalog View */}
      <Animated.View style={{ flex: 1, backgroundColor: '#ffffff' }}>
        {/* Safe Area Top Offset */}
        <View style={[styles.safeAreaTop, { height: insets.top || 24 }]} />

        {/* ── EXCHANGE MODE NOTIFICATION BANNER ── */}
        {exchangeState && (
          <View style={styles.exchangeStickyBanner}>
            <View style={styles.exchangeBannerRow}>
              <View style={{ flex: 1 }}>
                <View style={styles.exchangeBadgePill}>
                  <Text style={styles.exchangeBadgePillText}>EXCHANGE MODE</Text>
                </View>
                <Text style={styles.exchangeBannerTitle} numberOfLines={1}>
                  Replacing Order #{exchangeState.originalOrderId.slice(-6).toUpperCase()}
                </Text>
                <Text style={styles.exchangeBannerCredit}>
                  Credit Applied: ₹{Number(exchangeState.originalOrderPrice || 0).toLocaleString('en-IN')}
                </Text>
                <Text style={styles.exchangeBannerSubtitle}>
                  Browse Cikka Mall for your replacement. Differential computed automatically.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.exchangeExitBtn}
                onPress={() => setExchangeState(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.exchangeExitBtnText}>Exit</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ── 1. FIXED/STICKY HEADER + SEARCH BAR (Won't scroll with page content) ── */}
        <View style={styles.fixedHeaderContainer}>
          <Reanimated.View style={headerAnimatedStyle}>
            {/* Header Bar */}
            <View style={styles.headerBar}>
              <View style={styles.headerTitleWrap}>
                <Text style={styles.headerMainTitle}>Cikka Mall</Text>
                <Text style={styles.headerSubTitle}>Credit Card Exclusive</Text>
              </View>

              <View style={styles.headerIconsRow}>
                {/* Wishlist Button (Outline Heart + Red Badge) */}
                <TouchableOpacity
                  style={styles.headerIconBtn}
                  activeOpacity={0.8}
                  onPress={handleWishlistPress}
                >
                  <Svg
                    width={21}
                    height={21}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </Svg>
                  {wishlistCount > 0 && (
                    <Animated.View
                      style={[
                        styles.wishlistBadge,
                        { transform: [{ scale: badgeScaleAnim }] },
                      ]}
                    >
                      <Text style={styles.badgeText}>{wishlistCount}</Text>
                    </Animated.View>
                  )}
                </TouchableOpacity>

                {/* Shopping Bag Button (Outline Bag + Purple Badge) */}
                <TouchableOpacity
                  style={styles.headerIconBtn}
                  activeOpacity={0.8}
                  onPress={handleCartPress}
                >
                  <Svg
                    width={21}
                    height={21}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <Line x1="3" y1="6" x2="21" y2="6" />
                    <Path d="M16 10a4 4 0 0 1-8 0" />
                  </Svg>
                  {cartCount > 0 && (
                    <View style={styles.cartBadge}>
                      <Text style={styles.badgeText}>{cartCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Bar with Filter Sliders & Smart Animated Ticker */}
            <View style={[styles.searchBarOuter, { marginTop: 12 }]}>
              <View style={styles.searchBarInner}>
                <View style={styles.searchBarLeftClickArea}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      searchTickerOpacity.setValue(0);
                      setIsSearchFocused(true);
                      searchInputRef.current?.focus();
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                      <Circle cx={11} cy={11} r={8} />
                      <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </Svg>
                  </TouchableOpacity>

                  <Pressable
                    style={styles.searchInputContainer}
                    onPress={() => {
                      if (!isActive) {
                        searchInputRef.current?.blur();
                        return;
                      }
                      searchTickerOpacity.setValue(0);
                      setIsSearchFocused(true);
                      searchInputRef.current?.focus();
                    }}
                  >
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFillObject,
                        {
                          opacity: searchTickerOpacity,
                          display: isSearchFocused || !!search ? 'none' : 'flex',
                        },
                      ]}
                    >
                      <MallSmartSearchTicker isActive={isActive && !isSearchFocused && !search} />
                    </Animated.View>

                    <TextInput
                      ref={searchInputRef}
                      style={styles.searchInput}
                      value={search}
                      onChangeText={(text) => {
                        setSearch(text);
                        if (text) searchTickerOpacity.setValue(0);
                      }}
                      onTouchStart={() => {
                        searchTickerOpacity.setValue(0);
                        setIsSearchFocused(true);
                      }}
                      onFocus={() => {
                        searchTickerOpacity.setValue(0);
                        setIsSearchFocused(true);
                      }}
                      onBlur={() => {
                        setIsSearchFocused(false);
                        if (!search) {
                          Animated.timing(searchTickerOpacity, {
                            toValue: 1,
                            duration: 150,
                            useNativeDriver: true,
                          }).start();
                        }
                      }}
                      returnKeyType="search"
                      autoCapitalize="none"
                      cursorColor="#7C3AED"
                      selectionColor="rgba(124, 58, 237, 0.25)"
                    />
                  </Pressable>
                </View>

                {search.length > 0 && (
                  <TouchableOpacity
                    style={styles.searchClearBtn}
                    onPress={(e) => {
                      e.stopPropagation();
                      setSearch('');
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    activeOpacity={0.7}
                  >
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                      <Line x1="18" y1="6" x2="6" y2="18" />
                      <Line x1="6" y1="6" x2="18" y2="18" />
                    </Svg>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  ref={filterBtnRef}
                  style={[
                    styles.filterBtn,
                    sortBy !== 'popularity' && styles.filterBtnActive,
                  ]}
                  activeOpacity={0.75}
                  onPress={toggleFilterDropdown}
                >
                  <Svg
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={sortBy !== 'popularity' ? '#7C3AED' : '#334155'}
                    strokeWidth={2.2}
                  >
                    <Line x1="4" y1="21" x2="4" y2="14" />
                    <Line x1="4" y1="10" x2="4" y2="3" />
                    <Line x1="12" y1="21" x2="12" y2="12" />
                    <Line x1="12" y1="8" x2="12" y2="3" />
                    <Line x1="20" y1="21" x2="20" y2="16" />
                    <Line x1="20" y1="12" x2="20" y2="3" />
                    <Line x1="1" y1="14" x2="7" y2="14" />
                    <Line x1="9" y1="8" x2="15" y2="8" />
                    <Line x1="17" y1="16" x2="23" y2="16" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>
          </Reanimated.View>
        </View>

        <ScrollView
          style={styles.mainScrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          bounces={false}
          overScrollMode="never"
          onScroll={onScrollHandler}
          scrollEventThrottle={16}
          onScrollEndDrag={onScrollEndHandler}
          onMomentumScrollEnd={onScrollEndHandler}
          keyboardShouldPersistTaps="handled"
        >

          {search.trim().length > 0 || sortBy !== 'popularity' ? (
            <View style={styles.sectionWrap}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>
                  {search.trim().length > 0
                    ? `${filteredProducts.length} ${filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'} FOUND`
                    : `Sorted by: ${MALL_SORT_OPTIONS.find((s) => s.id === sortBy)?.label.toLowerCase()}`}
                </Text>
                {sortBy !== 'popularity' && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setSortBy('popularity')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.viewAllBtn}>Reset Filter ✕</Text>
                  </TouchableOpacity>
                )}
              </View>
              {filteredProducts.length === 0 ? (
                <View style={styles.emptySearchContainer}>
                  <Text style={styles.emptySearchTitle}>No products found for "{search}"</Text>
                  <Text style={styles.emptySearchSubtitle}>
                    Try searching for Apple, Nike, Sony, Shoeswear, or Electronics
                  </Text>
                </View>
              ) : (
                renderProductGrid(filteredProducts)
              )}
            </View>
          ) : (
            <>
              {/* ── 2. HERO AD BANNER CAROUSEL (Isolated & Memoized) ── */}
              <MallHeroBannerCarousel
                isActive={isActive}
                appWidth={appWidth}
                bannerAnimatedStyle={bannerAnimatedStyle}
                onCategoryPress={handleCategoryPress}
              />

              {/* ── 3. CATEGORIES (4 Vertical Pill Cards - Image 1) ── */}
              <Reanimated.View style={categoriesAnimatedStyle}>
                <View style={styles.sectionWrap}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionCategoryHeader}>CATEGORIES</Text>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                      <Text style={styles.viewAllBtn}>View All →</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.categoriesRow}>
                    {CATEGORY_ITEMS.map((cat) => (
                      <TouchableOpacity
                        key={cat.id}
                        style={styles.categoryPillCard}
                        activeOpacity={0.88}
                        onPress={() => handleCategoryPress(cat.id, undefined, undefined, false)}
                      >
                        {/* Top Portion with Color & Labels */}
                        <View style={[styles.categoryPillTop, { backgroundColor: cat.topBgColor }]}>
                          <Text
                            style={[
                              styles.categoryPillTitle,
                              cat.titleColor && { color: cat.titleColor },
                            ]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.8}
                          >
                            {cat.label}
                          </Text>
                          <Text style={styles.categoryPillDiscount}>
                            {cat.discount}
                          </Text>
                        </View>

                        {/* Bottom Portion with Image (or Split for Fashion) */}
                        <View style={styles.categoryPillBottom}>
                          {cat.isSplit ? (
                            <View style={styles.splitCategoryImages}>
                              <Image
                                source={{ uri: cat.splitLeftImage }}
                                style={styles.splitImgLeft}
                                contentFit="cover"
                                transition={150}
                                cachePolicy="memory-disk"
                              />
                              <Image
                                source={{ uri: cat.splitRightImage }}
                                style={styles.splitImgRight}
                                contentFit="cover"
                                transition={150}
                                cachePolicy="memory-disk"
                              />
                            </View>
                          ) : (
                            <Image
                              source={{ uri: cat.bottomImage }}
                              style={styles.categorySingleImg}
                              contentFit="cover"
                              transition={150}
                              cachePolicy="memory-disk"
                            />
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </Reanimated.View>

              {/* ── 4. FEATURED PRIVILEGES (2-Column Grid - Images 1 & 2) ── */}
              <Reanimated.View style={catalogAnimatedStyle}>
                <View style={styles.sectionWrap}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Featured Privileges</Text>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                      <Text style={styles.viewAllBtn}>View All →</Text>
                    </TouchableOpacity>
                  </View>

                  {catalogList.length === 0 && !isMallLoading ? (
                    <View style={styles.emptySearchContainer}>
                      <Text style={styles.emptySearchTitle}>
                        {mallCatalogError ? 'Unable to load Cikka Mall catalog' : 'No products available yet'}
                      </Text>
                      <Text style={styles.emptySearchSubtitle}>
                        {mallCatalogError?.message || 'Pull down to refresh or tap retry to load approved store items.'}
                      </Text>
                      <TouchableOpacity
                        style={{
                          marginTop: 14,
                          backgroundColor: '#09090b',
                          paddingHorizontal: 18,
                          paddingVertical: 10,
                          borderRadius: 12,
                        }}
                        activeOpacity={0.85}
                        onPress={refreshMallCatalog}
                      >
                        <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '700' }}>
                          Retry Catalog
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    renderProductGrid(catalogList.slice(0, 8))
                  )}
                </View>
              </Reanimated.View>


              {/* ── 6. TRENDING 🔥 (2-Column Grid - Images 3 & 4) ── */}
              <Reanimated.View style={catalogAnimatedStyle}>
                <View style={styles.sectionWrap}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Trending 🔥</Text>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                      <Text style={styles.viewAllBtn}>View All →</Text>
                    </TouchableOpacity>
                  </View>

                  {renderProductGrid(
                    liveTrendingProducts && liveTrendingProducts.length >= 2
                      ? liveTrendingProducts.slice(0, 4)
                      : catalogList.slice(0, 4)
                  )}
                </View>
              </Reanimated.View>

              {/* ── 7. TRENDY PICKS (Horizontal Carousel - Full Screen Width Bleed) ── */}
              <Reanimated.View style={catalogAnimatedStyle}>
                <View style={styles.trendySectionWrap}>
                  <View style={styles.trendyHeaderRow}>
                    <Text style={styles.sectionTitle}>Trendy Picks</Text>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                      <Text style={styles.viewAllBtn}>Explore →</Text>
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.trendyPicksScrollContent}
                  >
                    {(catalogList.length > 4 ? catalogList.slice(4, 12) : catalogList).map((item) => (
                      <MemoizedTrendyPickCard
                        key={item.id}
                        item={item}
                        isFav={isFavorite(item.id)}
                        onPress={handleProductPress}
                        onHold={handleProductHold}
                        onToggleWishlist={toggleWishlist}
                        onShare={handleProductShare}
                      />
                    ))}
                  </ScrollView>
                </View>
              </Reanimated.View>

              {/* ── 8-12. CURATED CATEGORY GROUPS (Progressively Staged: 0ms first-fold paint) ── */}
              {isContentExpanded && (
                <Reanimated.View style={catalogAnimatedStyle}>
                  {/* ── 8. CURATED CATEGORY 1: BEAUTY & COSMETICS ── */}
                  <CuratedCategoryGroupSection
                    sectionTitle="Earn More on Beauty"
                    exploreTitle="Explore More"
                    brands={BEAUTY_BRANDS}
                    essentialsTitle="Beauty Essentials"
                    essentials={getLiveCategoryEssentials('Cosmetic', BEAUTY_ESSENTIALS, BEAUTY_BRANDS.map((b) => b.name))}
                    categoryId="Cosmetic"
                    isFavorite={isFavorite}
                    onProductPress={handleProductPress}
                    onProductHold={handleProductHold}
                    onToggleWishlist={toggleWishlist}
                    onProductShare={handleProductShare}
                    onCategoryPress={handleCategoryPress}
                  />

                  {/* ── 9. CURATED CATEGORY 2: FASHION ── */}
                  <CuratedCategoryGroupSection
                    sectionTitle="Earn More on Fashion"
                    exploreTitle="Explore More"
                    brands={FASHION_BRANDS}
                    essentialsTitle="Fashion Essentials"
                    essentials={getLiveCategoryEssentials('Fashion', FASHION_ESSENTIALS, FASHION_BRANDS.map((b) => b.name))}
                    categoryId="Fashion"
                    isFavorite={isFavorite}
                    onProductPress={handleProductPress}
                    onProductHold={handleProductHold}
                    onToggleWishlist={toggleWishlist}
                    onProductShare={handleProductShare}
                    onCategoryPress={handleCategoryPress}
                  />

                  {/* ── 10. CURATED CATEGORY 3: BAGS & ACCESSORIES ── */}
                  <CuratedCategoryGroupSection
                    sectionTitle="Earn More on Bags"
                    exploreTitle="Explore More"
                    brands={BAG_BRANDS}
                    essentialsTitle="Bag Essentials"
                    essentials={getLiveCategoryEssentials('Bags', BAG_ESSENTIALS, BAG_BRANDS.map((b) => b.name))}
                    categoryId="Bags"
                    isFavorite={isFavorite}
                    onProductPress={handleProductPress}
                    onProductHold={handleProductHold}
                    onToggleWishlist={toggleWishlist}
                    onProductShare={handleProductShare}
                    onCategoryPress={handleCategoryPress}
                  />

                  {/* ── 11. CURATED CATEGORY 4: SHOESWEAR & SNEAKERS ── */}
                  <CuratedCategoryGroupSection
                    sectionTitle="Earn More on Shoeswear"
                    exploreTitle="Explore More"
                    brands={SHOES_BRANDS}
                    essentialsTitle="Shoeswear Essentials"
                    essentials={getLiveCategoryEssentials('Shoeswear', SHOES_ESSENTIALS, SHOES_BRANDS.map((b) => b.name))}
                    categoryId="Shoeswear"
                    isFavorite={isFavorite}
                    onProductPress={handleProductPress}
                    onProductHold={handleProductHold}
                    onToggleWishlist={toggleWishlist}
                    onProductShare={handleProductShare}
                    onCategoryPress={handleCategoryPress}
                  />

                  {/* ── 12. CURATED CATEGORY 5: PERFUMES & FRAGRANCES ── */}
                  <CuratedCategoryGroupSection
                    sectionTitle="Earn More on Perfumes"
                    exploreTitle="Explore More"
                    brands={PERFUME_BRANDS}
                    essentialsTitle="Perfume Essentials"
                    essentials={getLiveCategoryEssentials('Perfumes', PERFUME_ESSENTIALS, PERFUME_BRANDS.map((b) => b.name))}
                    categoryId="Cosmetic"
                    isFavorite={isFavorite}
                    onProductPress={handleProductPress}
                    onProductHold={handleProductHold}
                    onToggleWishlist={toggleWishlist}
                    onProductShare={handleProductShare}
                    onCategoryPress={handleCategoryPress}
                  />
                </Reanimated.View>
              )}
            </>
          )}

          {/* Generous bottom spacing for floating bottom navigation bar */}
          <View style={{ height: 130 }} />
        </ScrollView>
      </Animated.View>

      {/* Premium Shimmer Skeleton Overlay (Cross-fades out smoothly to reveal catalog) */}
      {isInitialLoading && (
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { opacity: skeletonOpacity, backgroundColor: '#ffffff', zIndex: 100 },
          ]}
          pointerEvents="none"
        >
          <MallSkeleton topInset={insets.top || 24} isActive={isActive} />
        </Animated.View>
      )}



      {/* ── 13. SORT & FILTER DROPDOWN POPOVER (Matching User Reference Image) ── */}
      <Modal
        visible={isSortDropdownVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsSortDropdownVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsSortDropdownVisible(false)}>
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.sortDropdownCard,
                {
                  top: dropdownCoords.top,
                  right: dropdownCoords.right,
                },
              ]}
            >
              <TouchableWithoutFeedback>
                <View style={styles.sortDropdownInner}>
                  {MALL_SORT_OPTIONS.map((opt, idx) => {
                    const isSelected = sortBy === opt.id;
                    const isLast = idx === MALL_SORT_OPTIONS.length - 1;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[
                          styles.sortDropdownItem,
                          !isLast && styles.sortDropdownItemDivider,
                          isSelected && styles.sortDropdownItemActive,
                        ]}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSortBy(opt.id);
                          setIsSortDropdownVisible(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.sortDropdownText,
                            isSelected && styles.sortDropdownTextActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </TouchableWithoutFeedback>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── 14. HOLD / LONG-PRESS POP-UP PREVIEW & DIRECT SHARE MODAL ── */}
      <ProductHoldPreviewModal
        visible={isPreviewVisible}
        product={previewProduct}
        originLayout={originLayout}
        onClose={handleClosePreview}
        isFav={previewProduct ? isFavorite(previewProduct.id) : false}
        onToggleWishlist={previewProduct ? () => toggleWishlist(previewProduct.id) : undefined}
        onPressProduct={handleProductPress}
      />

      <MallShareModal
        visible={!!shareProduct}
        product={shareProduct}
        onClose={() => setShareProduct(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    width: '100%',
    ...(Platform.OS === 'web' && {
      overscrollBehavior: 'none',
      overscrollBehaviorY: 'none',
    } as any),
  },
  safeAreaTop: {
    height: Platform.OS === 'ios' ? 46 : StatusBar.currentHeight || 24,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: '#ffffff',
    width: '100%',
    ...(Platform.OS === 'web' && {
      overscrollBehavior: 'none',
      overscrollBehaviorY: 'none',
    } as any),
  },
  fixedHeaderContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
    zIndex: 30,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 130,
    gap: 22,
  },

  /* ── 1. HEADER (Image 1) ── */
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  headerTitleWrap: {
    flexDirection: 'column',
  },
  headerMainTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  headerSubTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  headerIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EDF3F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wishlistBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 10,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 10,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
  },

  /* ── 2. SEARCH BAR (Image 1) ── */
  searchBarOuter: {
    width: '100%',
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    backgroundColor: '#F1F5F9',
    borderRadius: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  searchBarLeftClickArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    height: '100%',
  },
  searchInputContainer: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    justifyContent: 'center',
    position: 'relative',
  },
  searchInput: {
    width: '100%',
    height: '100%',
    fontSize: 14,
    fontWeight: '500',
    color: '#09090b',
    backgroundColor: 'transparent',
    zIndex: 2,
    paddingVertical: 0,
    paddingHorizontal: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  smartSearchRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as any) : {}),
  },
  smartSearchPrefixText: {
    color: '#64748b',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  smartSearchClipper: {
    flex: 1,
    height: 24,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  smartSearchWordWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  smartSearchWordText: {
    color: '#64748b',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  searchClearBtn: {
    padding: 6,
    marginRight: 6,
  },
  emptySearchContainer: {
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySearchTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySearchSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: '#EDE9FE',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  sortDropdownCard: {
    position: 'absolute',
    width: 215,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.85)',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 16,
    zIndex: 99999,
  },
  sortDropdownInner: {
    backgroundColor: '#FFFFFF',
  },
  sortDropdownItem: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  sortDropdownItemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sortDropdownItemActive: {
    backgroundColor: '#FAF5FF',
  },
  sortDropdownText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: -0.2,
  },
  sortDropdownTextActive: {
    color: '#7C3AED',
  },

  /* ── 3. HERO DROP BANNER (Image 1) ── */
  bannerContainer: {
    width: '100%',
    height: 230,
    borderRadius: 26,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 6,
  },
  bannerSlide: {
    height: 230,
    position: 'relative',
    justifyContent: 'space-between',
    padding: 20,
  },
  bannerWatchImage: {
    position: 'absolute',
    right: -20,
    top: 10,
    width: '64%',
    height: '90%',
  },
  bannerBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
  },
  bannerBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  bannerContent: {
    gap: 12,
    zIndex: 2,
  },
  bannerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 30,
  },
  bannerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerCtaBtn: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCtaText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  bannerSubText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 11.5,
    fontWeight: '600',
  },
  bannerDotsWrap: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bannerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  bannerDotActive: {
    width: 22,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },

  /* ── 4. CATEGORIES (Image 1) ── */
  sectionWrap: {
    width: '100%',
  },
  sectionCategoryHeader: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  categoriesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  categoryPillCard: {
    flex: 1,
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    backgroundColor: '#F8FAFC',
  },
  categoryPillTop: {
    height: 62,
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  categoryPillTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#09090B',
    letterSpacing: -0.2,
  },
  categoryPillDiscount: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
    marginTop: 2,
    letterSpacing: 0.4,
  },
  categoryPillBottom: {
    flex: 1,
    overflow: 'hidden',
  },
  categorySingleImg: {
    width: '100%',
    height: '100%',
  },
  splitCategoryImages: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
  },
  splitImgLeft: {
    width: '50%',
    height: '100%',
  },
  splitImgRight: {
    width: '50%',
    height: '100%',
  },

  /* ── 5. PRODUCT GRIDS & CARDS (Exact User Attachment Match: #EDF3F9) ── */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  viewAllBtn: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  gridContainer: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 14,
    marginBottom: 16,
  },
  cardContainer: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#EDF3F9',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardImageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 25,
  },
  cardShareBtn: {
    position: 'absolute',
    top: 52,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 25,
  },
  trendyShareBtn: {
    position: 'absolute',
    top: 48,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 25,
  },
  cardInfoWrap: {
    backgroundColor: '#EDF3F9',
    paddingHorizontal: 13,
    paddingTop: 11,
    paddingBottom: 14,
  },
  cardBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardBrandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  cardRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardStar: {
    color: '#F59E0B',
    fontSize: 12,
  },
  cardRatingScore: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
    lineHeight: 19,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  cardPointsBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 10,
  },
  cardPointsBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#9333EA',
  },

  /* ── 6. SEARCH BY BRANDS CIRCULAR BADGES (Image 2) ── */
  brandSwipeHeader: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  brandsCircleScrollContent: {
    gap: 16,
    paddingVertical: 6,
  },
  brandCircleItem: {
    alignItems: 'center',
    width: 68,
  },
  brandCircleBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  brandCircleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  /* ── 7. TRENDY PICKS (Full Screen Width Bleed) ── */
  trendySectionWrap: {
    marginHorizontal: -16,
  },
  trendyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  trendyPicksScrollContent: {
    paddingHorizontal: 16,
    gap: 12,
    paddingVertical: 4,
  },
  trendyPickCard: {
    width: 156,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#EDF3F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  trendyPickImgWrap: {
    width: '100%',
    height: 140,
    backgroundColor: '#0F172A',
  },
  trendyPickImg: {
    width: '100%',
    height: '100%',
  },
  trendyPickInfo: {
    padding: 12,
    gap: 2,
  },
  trendyPickBrand: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  trendyPickTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  trendyPickPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },

  /* ── 8. DARK PARTNER SECTIONS ("Earn More on ...") ── */
  curatedGroupSection: {
    marginHorizontal: -16,
  },
  curatedProductsSection: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 26,
  },
  beautyPartnerSection: {
    paddingVertical: 22,
    marginTop: 0,
    marginBottom: 0,
  },
  beautyPartnerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  beautyPartnerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  beautyPartnerExploreBtn: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C084FC',
  },
  beautyPartnerScrollContent: {
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 6,
  },
  beautyBrandCard: {
    width: 162,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#121826',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  beautyBrandImageWrap: {
    width: '100%',
    height: 154,
    position: 'relative',
    overflow: 'hidden',
  },
  beautyBrandImg: {
    width: '100%',
    height: '100%',
  },
  beautyBrandOverlayBadge: {
    position: 'absolute',
    top: 12,
    left: 10,
    right: 10,
    alignItems: 'center',
  },
  beautyBrandOverlayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.4,
    textShadowColor: 'rgba(0, 0, 0, 0.85)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 5,
    textAlign: 'center',
  },
  beautyBrandInfo: {
    padding: 12,
    gap: 3,
  },
  beautyBrandName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  beautyBrandCategory: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  beautyBrandReward: {
    fontSize: 11,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.6,
    marginTop: 4,
  },

  /* ── 9. DISCOUNT & CURATED BADGES ── */
  discountBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 7,
    zIndex: 10,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  beautyRewardBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    zIndex: 10,
  },
  beautyRewardBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  beautyBrandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  beautyCiText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9333EA',
  },

  /* ── 10. PREVIEW MODAL ── */
  previewModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  previewCardOuter: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  previewCardTouchable: {
    width: '100%',
    alignItems: 'center',
  },
  previewCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 18,
  },
  previewImageWrap: {
    width: '100%',
    height: 250,
    backgroundColor: '#F1F5F9',
    position: 'relative',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewHeartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 25,
  },
  previewBody: {
    padding: 18,
  },
  previewBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewBrandText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  previewRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewStar: {
    color: '#F59E0B',
    fontSize: 13,
  },
  previewRatingScore: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#09090B',
  },
  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090B',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 16,
  },
  previewPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  previewPriceLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  previewPriceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#09090B',
  },
  previewOfferPill: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  previewOfferPillText: {
    color: '#7E22CE',
    fontSize: 12,
    fontWeight: '800',
  },
  previewShareCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    width: '100%',
  },
  previewShareCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  exchangeStickyBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#1e1b4b',
    borderWidth: 1.5,
    borderColor: '#6366f1',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  exchangeBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  exchangeBadgePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#4338ca',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  exchangeBadgePillText: {
    color: '#e0e7ff',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  exchangeBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  exchangeBannerCredit: {
    fontSize: 13,
    fontWeight: '700',
    color: '#a5b4fc',
    marginTop: 2,
  },
  exchangeBannerSubtitle: {
    fontSize: 11,
    color: '#c7d2fe',
    marginTop: 3,
    lineHeight: 15,
  },
  exchangeExitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  exchangeExitBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});
