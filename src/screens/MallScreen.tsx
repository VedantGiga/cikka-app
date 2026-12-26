import { DEV_MOCK_CATALOG } from '@/services/mallService';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import { HoldableCard } from '@/components/mall/HoldableCard';
import MallShareModal from '@/components/mall/MallShareModal';
import { ProductHoldPreviewModal, type OriginLayout } from '@/components/mall/ProductHoldPreviewModal';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useMallProducts } from '@/hooks/useMallProducts';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useRewardsConfig } from '@/services/rewardsConfig';
import '@/utils/applyGlobalFont';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Animated,
  Easing,
  InteractionManager,
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Reanimated, {
  Extrapolation,
  Easing as ReanimatedEasing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { SmartSearchTicker } from '../components/common/SmartSearchTicker';
import { useNavScrollHandlers } from '../context/NavVisibilityContext';
import { useResponsive } from '../hooks/useResponsive';

// ── Fest section visibility store ────────────────────────────────────────────
// Which curated "fest" sections are on screen + whether Mall is active.
// Kept OUTSIDE React state so tab activation & scrolling only re-render the single
// visible fest section (usually 0 when at top of Mall), never the whole MallScreen.
const festVisibility = (() => {
  let state: Record<string, boolean> = {};
  let screenActive = false;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  return {
    get: (key: string) => screenActive && Boolean(state[key]),
    getAll: () => state,
    set: (next: Record<string, boolean>) => {
      state = next;
      notify();
    },
    setScreenActive: (active: boolean) => {
      if (screenActive === active) return;
      screenActive = active;
      notify();
    },
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
})();

function useFestVisible(key: string): boolean {
  return useSyncExternalStore(
    festVisibility.subscribe,
    () => festVisibility.get(key),
    () => false
  );
}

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
  isSpecialSellerProduct
} from '@/data/mallCatalog';

import { hitSlopFor } from '@/constants/touch';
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
const MallSmartSearchTicker = React.memo(({ isActive, fontSize }: { isActive: boolean; fontSize?: number }) => (
  <SmartSearchTicker
    prefix="search by "
    items={MALL_SMART_SEARCH_ITEMS}
    isActive={isActive}
    prefixStyle={fontSize ? { color: '#64748b', fontSize, fontFamily: 'Inter-Medium', fontWeight: '500' } : undefined}
    wordStyle={fontSize ? { color: '#64748b', fontSize, fontFamily: 'Inter-Medium', fontWeight: '500' } : undefined}
  />
));

/* ── CURATED CATEGORY STRIPE THEMES (Hoisted to avoid re-creation on render) ── */
export interface CategoryStripeTheme {
  bannerGradient: readonly [string, string, ...string[]];
  titleColor: string;
  festColor: string;
  subtitleColor: string;
  heroBadgeBg: string;
  cardStripBg: string;
  festName: string;
  discountTag: string;
  bgGradient: [string, string];
  cardBg: string;
  cardBorder: string;
  accentColor: string;
  productsBg: string;
}

const CATEGORY_STRIPE_THEMES: Record<string, CategoryStripeTheme> = {
  beauty: {
    bannerGradient: ['#FCE7F3', '#FBCFE8', '#F9A8D4'],
    titleColor: '#831843',
    festColor: '#9D174D',
    subtitleColor: '#BE185D',
    heroBadgeBg: '#831843',
    cardStripBg: '#9D174D',
    festName: 'Beauty',
    discountTag: 'Up to 35% Rewards',
    bgGradient: ['#1e0a24', '#0d0414'],
    cardBg: '#1f0d26',
    cardBorder: 'rgba(244, 114, 182, 0.25)',
    accentColor: '#f472b6',
    productsBg: '#FCE7F3', // richer, darker rose blush tint (pink-100)
  },
  fashion: {
    bannerGradient: ['#E0EDFE', '#C9DEFF', '#B3D0FE'],
    titleColor: '#1E3A8A',
    festColor: '#1D4ED8',
    subtitleColor: '#2563EB',
    heroBadgeBg: '#1E3A8A',
    cardStripBg: '#1D4ED8',
    festName: 'Fashion',
    discountTag: 'Up to 65% Rewards',
    bgGradient: ['#0c1533', '#050a1a'],
    cardBg: '#111b3d',
    cardBorder: 'rgba(96, 165, 250, 0.25)',
    accentColor: '#60a5fa',
    productsBg: '#DBEAFE', // richer, darker sky blue tint (blue-100)
  },
  bags: {
    bannerGradient: ['#FEF3C7', '#FDE68A', '#FCD34D'],
    titleColor: '#78350F',
    festColor: '#B45309',
    subtitleColor: '#D97706',
    heroBadgeBg: '#78350F',
    cardStripBg: '#B45309',
    festName: 'Bags',
    discountTag: 'Up to 60% Rewards',
    bgGradient: ['#241506', '#0e0802'],
    cardBg: '#2a1a08',
    cardBorder: 'rgba(251, 191, 36, 0.25)',
    accentColor: '#fbbf24',
    productsBg: '#FEF3C7', // richer, darker warm amber tint (amber-100)
  },
  shoeswear: {
    bannerGradient: ['#D1FAE5', '#A7F3D0', '#6EE7B7'],
    titleColor: '#064E3B',
    festColor: '#047857',
    subtitleColor: '#059669',
    heroBadgeBg: '#064E3B',
    cardStripBg: '#047857',
    festName: 'Shoes',
    discountTag: 'Starting From ₹499',
    bgGradient: ['#072119', '#030f0b'],
    cardBg: '#0c2e23',
    cardBorder: 'rgba(52, 211, 153, 0.25)',
    accentColor: '#34d399',
    productsBg: '#D1FAE5', // richer, darker emerald mint tint (emerald-100)
  },
  perfumes: {
    bannerGradient: ['#F3E8FF', '#E9D5FF', '#D8B4FE'],
    titleColor: '#4C1D95',
    festColor: '#6D28D9',
    subtitleColor: '#7C3AED',
    heroBadgeBg: '#4C1D95',
    cardStripBg: '#6D28D9',
    festName: 'Fragrance',
    discountTag: 'Up to 45% Rewards',
    bgGradient: ['#1a0930', '#0a0314'],
    cardBg: '#220e3d',
    cardBorder: 'rgba(192, 132, 252, 0.25)',
    accentColor: '#c084fc',
    productsBg: '#F3E8FF', // richer, darker royal lilac tint (purple-100)
  },
};

/* ── CURATED DYNAMIC PALETTES FOR SELLER-CREATED CATEGORIES (Electronics, Home, Lifestyle, etc.) ── */
const DYNAMIC_CATEGORY_PALETTES: CategoryStripeTheme[] = [
  // 1. Electric Cyan / Sky (Tech / Electronics / Digital / Audio)
  {
    bannerGradient: ['#E0F2FE', '#BAE6FD', '#7DD3FC'],
    titleColor: '#075985',
    festColor: '#0284C7',
    subtitleColor: '#0369A1',
    heroBadgeBg: '#075985',
    cardStripBg: '#0284C7',
    festName: 'Electronics',
    discountTag: 'Up to 50% Rewards',
    bgGradient: ['#082f49', '#02131d'],
    cardBg: '#0b3a5b',
    cardBorder: 'rgba(56, 189, 248, 0.25)',
    accentColor: '#38bdf8',
    productsBg: '#E0F2FE',
  },
  // 2. Warm Tangerine / Amber (Home / Living / Kitchen / Furniture)
  {
    bannerGradient: ['#FFEDD5', '#FED7AA', '#FDBA74'],
    titleColor: '#9A3412',
    festColor: '#C2410C',
    subtitleColor: '#EA580C',
    heroBadgeBg: '#9A3412',
    cardStripBg: '#C2410C',
    festName: 'Home',
    discountTag: 'Starting From ₹199',
    bgGradient: ['#2e1505', '#140801'],
    cardBg: '#3d1c07',
    cardBorder: 'rgba(251, 146, 60, 0.25)',
    accentColor: '#fb923c',
    productsBg: '#FFEDD5',
  },
  // 3. Luxurious Violet / Indigo (Watches / Jewelry / Audio / Accessories)
  {
    bannerGradient: ['#EDE9FE', '#DDD6FE', '#C4B5FD'],
    titleColor: '#4338CA',
    festColor: '#4F46E5',
    subtitleColor: '#6366F1',
    heroBadgeBg: '#4338CA',
    cardStripBg: '#4F46E5',
    festName: 'Watches',
    discountTag: 'Up to 40% Rewards',
    bgGradient: ['#1e1b4b', '#0b092b'],
    cardBg: '#272363',
    cardBorder: 'rgba(129, 140, 248, 0.25)',
    accentColor: '#818cf8',
    productsBg: '#EDE9FE',
  },
  // 4. Emerald Teal / Mint (Sports / Fitness / Health / Outdoors)
  {
    bannerGradient: ['#CCFBF1', '#99F6E4', '#5EEAD4'],
    titleColor: '#115E59',
    festColor: '#0D9488',
    subtitleColor: '#0F766E',
    heroBadgeBg: '#115E59',
    cardStripBg: '#0D9488',
    festName: 'Sports',
    discountTag: 'Up to 60% Rewards',
    bgGradient: ['#042f2e', '#011616'],
    cardBg: '#073d3c',
    cardBorder: 'rgba(45, 212, 191, 0.25)',
    accentColor: '#2dd4bf',
    productsBg: '#CCFBF1',
  },
  // 5. Rose Gold / Coral Sunset (Jewelry / Gifts / Lifestyle)
  {
    bannerGradient: ['#FFE4E6', '#FECDD3', '#FDA4AF'],
    titleColor: '#9F1239',
    festColor: '#BE123C',
    subtitleColor: '#E11D48',
    heroBadgeBg: '#9F1239',
    cardStripBg: '#BE123C',
    festName: 'Lifestyle',
    discountTag: 'Up to 45% Rewards',
    bgGradient: ['#310b16', '#140308'],
    cardBg: '#42101e',
    cardBorder: 'rgba(251, 113, 133, 0.25)',
    accentColor: '#fb7185',
    productsBg: '#FFE4E6',
  },
];

const getDynamicCategoryTheme = (categoryName: string, index: number): CategoryStripeTheme => {
  const catLower = categoryName.toLowerCase();
  let basePalette = DYNAMIC_CATEGORY_PALETTES[index % DYNAMIC_CATEGORY_PALETTES.length];

  if (catLower.includes('electr') || catLower.includes('tech') || catLower.includes('gadget') || catLower.includes('audio')) {
    basePalette = DYNAMIC_CATEGORY_PALETTES[0]; // Cyan / Tech
  } else if (catLower.includes('home') || catLower.includes('liv') || catLower.includes('kitchen') || catLower.includes('decor')) {
    basePalette = DYNAMIC_CATEGORY_PALETTES[1]; // Warm Tangerine
  } else if (catLower.includes('watch') || catLower.includes('lux') || catLower.includes('jewel')) {
    basePalette = DYNAMIC_CATEGORY_PALETTES[2]; // Indigo / Luxury
  } else if (catLower.includes('sport') || catLower.includes('fit') || catLower.includes('health') || catLower.includes('well')) {
    basePalette = DYNAMIC_CATEGORY_PALETTES[3]; // Teal / Sport
  } else if (catLower.includes('life') || catLower.includes('gift')) {
    basePalette = DYNAMIC_CATEGORY_PALETTES[4]; // Rose Gold / Coral
  }

  return {
    ...basePalette,
    festName: categoryName.replace(/fest/i, '').trim() || categoryName,
    discountTag: basePalette.discountTag || 'Up to 50% Rewards',
  };
};

const isIgnoredCategory = (cat?: string | null): boolean => {
  if (!cat) return true;
  const c = cat.toLowerCase().trim();
  return (
    c.includes('reward') ||
    c.includes('point') ||
    c.includes('cashback') ||
    c === 'general' ||
    c === 'curated' ||
    c === 'special' ||
    c === 'default' ||
    c === 'test' ||
    c === 'sample' ||
    c === 'credit_card' ||
    c === 'card' ||
    c === 'all' ||
    c === 'wishlist' ||
    c === 'saved' ||
    c === 'favorite' ||
    c === 'favorites'
  );
};

const isStandardCategory = (cat?: string | null, title?: string): boolean => {
  if (!cat) return false;
  const c = cat.toLowerCase().trim();
  const t = (title || '').toLowerCase().trim();

  // Apparel / Fashion detection via category OR product title
  if (
    c.includes('fashion') || c.includes('cloth') || c.includes('apparel') ||
    t.includes('shirt') || t.includes('linen') || t.includes('jeans') || t.includes('dress') ||
    t.includes('pant') || t.includes('t-shirt') || t.includes('trousers') || t.includes('hoodie') ||
    t.includes('jacket') || t.includes('cotton')
  ) {
    return true;
  }

  // Cosmetics / Beauty detection via category OR product title
  if (
    c.includes('cosmetic') || c.includes('beauty') || c.includes('skin') ||
    t.includes('makeup') || t.includes('lipstick') || t.includes('serum') || t.includes('cream')
  ) {
    return true;
  }

  // Bags detection
  if (
    c.includes('bag') || c.includes('purse') || c.includes('wallet') ||
    t.includes('backpack') || t.includes('tote') || t.includes('handbag')
  ) {
    return true;
  }

  // Shoes detection
  if (
    c.includes('shoe') || c.includes('footwear') || c.includes('sneaker') ||
    t.includes('sneaker') || t.includes('sandal') || t.includes('boots') || t.includes('loafers')
  ) {
    return true;
  }

  // Perfumes detection
  if (
    c.includes('perfume') || c.includes('fragrance') || c.includes('scent') ||
    t.includes('parfum') || t.includes('cologne') || t.includes('eau de')
  ) {
    return true;
  }

  if (isIgnoredCategory(c)) return true;

  return false;
};

const chunkProducts = <T,>(items: T[], cols = 2): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += cols) {
    chunks.push(items.slice(i, i + cols));
  }
  return chunks;
};

/* ── MEMOIZED PRODUCT CARD (2 cols phone, 3 cols tablet/iPad) ── */
interface MemoizedMallProductCardProps {
  product: MallProduct;
  isFav: boolean;
  onPress: (p: MallProduct, bgColor?: string) => void;
  onHold: (p: MallProduct, origin: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onShare?: (p: MallProduct) => void;
  isTablet?: boolean;
  mScale?: number;
  rewardsVersion?: number;
}

const MemoizedMallProductCard = React.memo(({
  product,
  isFav,
  onPress,
  onHold,
  onToggleWishlist,
  onShare,
  isTablet = false,
  mScale = 1,
}: MemoizedMallProductCardProps) => {
  const isSpecial = isSpecialSellerProduct(product);
  const ciPts = getCIPointsForPrice(product.price, 1, isSpecial);
  const cardBg = isSpecial ? '#DBEAFE' : '#EDF3F9';

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <HoldableCard
        style={[
          styles.cardContainer,
          isTablet && { borderRadius: Math.round(24 * mScale) },
          { backgroundColor: cardBg, borderWidth: 0, borderColor: 'transparent', shadowOpacity: 0, elevation: 0 },
        ]}
        onPress={() => onPress(product, isSpecial ? '#DBEAFE' : '#ffffff')}
        onHold={(origin) => onHold({ ...product, isSpecial, ciPts } as any, origin)}
      >
        <View
          style={[
            styles.cardImageWrap,
            isTablet && {
              height: Math.round(170 * mScale),
              borderTopLeftRadius: Math.round(24 * mScale),
              borderTopRightRadius: Math.round(24 * mScale),
            },
          ]}
        >
          <Image
            source={{ uri: product.image }}
            recyclingKey={String(product.id)}
            style={styles.cardImage}
            contentFit="cover"
            transition={0}
            cachePolicy="memory-disk"
          />
        </View>

        <View style={[styles.cardInfoWrap, isTablet && { paddingHorizontal: 15, paddingTop: 13, paddingBottom: 16 }]}>
          <View style={styles.cardBrandRow}>
            <Text style={[styles.cardBrandText, isTablet && { fontSize: Math.round(11 * mScale) }]} numberOfLines={1}>
              {product.brand?.toUpperCase() || 'OFFICIAL'}
            </Text>
            <View style={[styles.cardRatingWrap, !(Number(product.reviews) > 0) && { display: 'none' }]}>
              <Text style={[styles.cardStar, isTablet && { fontSize: Math.round(12 * mScale) }]}>★</Text>
              <Text style={[styles.cardRatingScore, isTablet && { fontSize: Math.round(11.5 * mScale) }]}>
                {product.rating ? product.rating.toFixed(1) : ''}
              </Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, isTablet && { fontSize: Math.round(14.5 * mScale), lineHeight: Math.round(19 * mScale) }]} numberOfLines={1}>
            {product.title}
          </Text>

          <View style={styles.cardPriceRow}>
            <Text style={[styles.cardPriceText, isTablet && { fontSize: Math.round(16.5 * mScale) }]}>
              ₹{product.price.toLocaleString('en-IN')}
            </Text>
            <View style={styles.cardPointsBadge}>
              <Text style={[styles.cardPointsBadgeText, isTablet && { fontSize: Math.round(11.5 * mScale) }]}>
                +{ciPts}
              </Text>
            </View>
          </View>
        </View>
      </HoldableCard>

      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(product.id)}
        size={isTablet ? 20 : 17}
        buttonSize={isTablet ? 42 : 36}
        style={styles.cardHeartBtn}
      />
    </View>
  );
});

/* ── MEMOIZED CURATED ESSENTIALS CARD ── */
interface MemoizedCuratedEssentialCardProps {
  item: CuratedEssentialItem;
  isFav: boolean;
  bgColor?: string;
  onPress: (p: MallProduct, bgColor?: string) => void;
  onHold: (p: MallProduct, origin: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onShare?: (p: MallProduct) => void;
  isTablet?: boolean;
  mScale?: number;
  rewardsVersion?: number;
}

const MemoizedCuratedEssentialCard = React.memo(({
  item,
  isFav,
  bgColor,
  onPress,
  onHold,
  onToggleWishlist,
  onShare,
  isTablet = false,
  mScale = 1,
}: MemoizedCuratedEssentialCardProps) => {
  // All items inside CuratedCategoryGroupSection (the colourful stripes) are colourful zoned products with 25% rewards
  const rewardPts = getCIPointsForPrice(item.price, 1, true);
  const discount = getProductDiscount(item.id, item.title);

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <HoldableCard
        style={[
          styles.cardContainer,
          isTablet && { borderRadius: Math.round(24 * mScale) },
          {
            backgroundColor: '#FFFFFF',
            borderWidth: 0,
            borderColor: 'transparent',
            shadowOpacity: 0,
            elevation: 0,
          },
        ]}
        onPress={() => onPress(item as any, bgColor)}
        onHold={(origin) => onHold({ ...(item as any), isSpecial: true, ciPts: rewardPts }, origin)}
      >
        <View
          style={[
            styles.cardImageWrap,
            isTablet && {
              height: Math.round(170 * mScale),
              borderTopLeftRadius: Math.round(24 * mScale),
              borderTopRightRadius: Math.round(24 * mScale),
            },
          ]}
        >
          <Image
            source={{ uri: item.image }}
            recyclingKey={String(item.id)}
            style={styles.cardImage}
            contentFit="cover"
            transition={0}
            cachePolicy="memory-disk"
          />
          <View style={styles.discountBadge}>
            <Svg
              width={isTablet ? 148 : 132}
              height={isTablet ? 26 : 24}
              viewBox="0 0 132 24"
              style={StyleSheet.absoluteFill}
            >
              <Path
                d="M 0 24 C 10 24, 12 2, 22 2 L 110 2 C 120 2, 122 24, 132 24 Z"
                fill="#FFFFFF"
              />
            </Svg>
            <View style={styles.discountBadgeContent}>
              <Svg width={11} height={11} viewBox="0 0 24 24" fill="none">
                <Rect x="3" y="8" width="18" height="4" rx="1" stroke="#7C3AED" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M12 8v13" stroke="#7C3AED" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" stroke="#7C3AED" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" stroke="#7C3AED" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <Text style={[styles.discountBadgeText, isTablet && { fontSize: 11 }]}>{discount}% Rewards</Text>
            </View>
          </View>
        </View>

        <View style={[styles.cardInfoWrap, isTablet && { paddingHorizontal: 15, paddingTop: 13, paddingBottom: 16 }, { backgroundColor: '#FFFFFF' }]}>
          <View style={styles.cardBrandRow}>
            <Text style={[styles.cardBrandText, isTablet && { fontSize: Math.round(11 * mScale) }]} numberOfLines={1}>
              {item.brand.toUpperCase()}
            </Text>
            <View style={[styles.cardRatingWrap, !(Number((item as any).reviews) > 0) && { display: 'none' }]}>
              <Text style={[styles.cardStar, isTablet && { fontSize: Math.round(12 * mScale) }]}>★</Text>
              <Text style={[styles.cardRatingScore, isTablet && { fontSize: Math.round(11.5 * mScale) }]}>
                {item.rating ? item.rating.toFixed(1) : ''}
              </Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, isTablet && { fontSize: Math.round(14.5 * mScale), lineHeight: Math.round(19 * mScale) }]} numberOfLines={1}>
            {item.title}
          </Text>

          <View style={styles.cardPriceRow}>
            <Text style={[styles.cardPriceText, isTablet && { fontSize: Math.round(16.5 * mScale) }]}>₹{item.price.toLocaleString('en-IN')}</Text>
            <View style={styles.cardPointsBadge}>
              <Text style={[styles.cardPointsBadgeText, isTablet && { fontSize: Math.round(11.5 * mScale) }]}>+{rewardPts}</Text>
            </View>
          </View>
        </View>
      </HoldableCard>

      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(item.id)}
        size={isTablet ? 20 : 17}
        buttonSize={isTablet ? 42 : 36}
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
  isTablet?: boolean;
  mScale?: number;
}

const MemoizedTrendyPickCard = React.memo(({
  item,
  isFav,
  onPress,
  onHold,
  onToggleWishlist,
  onShare,
  isTablet = false,
  mScale = 1,
}: MemoizedTrendyPickCardProps) => {
  return (
    <View style={{ position: 'relative' }}>
      <HoldableCard
        style={[
          styles.trendyPickCard,
          isTablet && { width: Math.round(156 * mScale), borderRadius: Math.round(22 * mScale) },
        ]}
        onPress={() => onPress(item)}
        onHold={(origin) => onHold(item, origin)}
      >
        <View style={[styles.trendyPickImgWrap, isTablet && { height: Math.round(140 * mScale) }]}>
          <Image
            source={{ uri: item.image }}
            recyclingKey={String(item.id)}
            style={styles.trendyPickImg}
            contentFit="cover"
            transition={0}
            cachePolicy="memory-disk"
          />
        </View>
        <View style={[styles.trendyPickInfo, isTablet && { padding: 15, gap: 4 }]}>
          <Text style={[styles.trendyPickBrand, isTablet && { fontSize: Math.round(10.5 * mScale) }]}>{item.brand}</Text>
          <Text style={[styles.trendyPickTitle, isTablet && { fontSize: Math.round(13 * mScale) }]} numberOfLines={1}>{item.title}</Text>
          <Text style={[styles.trendyPickPrice, isTablet && { fontSize: Math.round(15 * mScale) }]}>₹{item.price.toLocaleString('en-IN')}</Text>
        </View>
      </HoldableCard>
      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(item.id)}
        size={isTablet ? 18 : 15}
        buttonSize={isTablet ? 38 : 32}
        style={styles.cardHeartBtn}
      />
    </View>
  );
});

/* ── FEST HEADER MOTION WITH MINIMAL CONTINUOUS CLOUDS (6-SECOND CYCLE) ── */
interface FestHeaderMotionAreaProps {
  theme: (typeof CATEGORY_STRIPE_THEMES)[string];
  primaryBrand?: CuratedBrandPartner;
  discountTag: string;
  isInView?: boolean;
}

const FestHeaderMotionArea = React.memo(({
  theme,
  primaryBrand,
  discountTag,
  isInView = false,
}: FestHeaderMotionAreaProps) => {
  // Continuous Cloud Animations (Independent continuous horizontal drift & vertical float)
  const cloudTranslateX = useState(() => new Animated.Value(0))[0];
  const cloudBob = useState(() => new Animated.Value(0))[0];

  // 6-Second Wonder Motion Phase Transitions
  const phase1Opacity = useState(() => new Animated.Value(1))[0];
  const phase1TranslateY = useState(() => new Animated.Value(0))[0];
  const phase2Opacity = useState(() => new Animated.Value(0))[0];
  const phase2TranslateY = useState(() => new Animated.Value(8))[0];

  const animsRef = useRef<{
    wonderMotion?: Animated.CompositeAnimation;
    cloudDriftLoop?: Animated.CompositeAnimation;
    cloudBobLoop?: Animated.CompositeAnimation;
  }>({});

  useEffect(() => {
    if (!isInView) {
      // Pause & reset all animations when section is offscreen
      animsRef.current.wonderMotion?.stop();
      animsRef.current.cloudDriftLoop?.stop();
      animsRef.current.cloudBobLoop?.stop();
      phase1Opacity.setValue(1);
      phase1TranslateY.setValue(0);
      phase2Opacity.setValue(0);
      phase2TranslateY.setValue(8);
      cloudTranslateX.setValue(0);
      cloudBob.setValue(0);
      return;
    }

    // Reset initial values before starting fresh entrance
    phase1Opacity.setValue(1);
    phase1TranslateY.setValue(0);
    phase2Opacity.setValue(0);
    phase2TranslateY.setValue(8);
    cloudTranslateX.setValue(0);
    cloudBob.setValue(0);

    // 1. Continuous Cloud Horizontal Drift (infinite seamless loop over 360px track)
    const cloudDriftLoop = Animated.loop(
      Animated.timing(cloudTranslateX, {
        toValue: -360,
        duration: 11000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    animsRef.current.cloudDriftLoop = cloudDriftLoop;
    cloudDriftLoop.start();

    // 2. Gentle Cloud Bobbing (subtle organic breathing)
    const cloudBobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudBob, {
          toValue: -3,
          duration: 2500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(cloudBob, {
          toValue: 3,
          duration: 2500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    animsRef.current.cloudBobLoop = cloudBobLoop;
    cloudBobLoop.start();

    // 3. Overall 6-Second Wonder Motion Loop:
    //    Phase 1: "Fashion Fest" + "upto 65% off" (3.5s total: 2800ms hold when user reaches, 350ms out)
    //    Phase 2: "Powered by : xyz" (2.5s total: 300ms in, 1850ms hold, 350ms out)
    //    Phase 1: Return (350ms in)
    const wonderMotion = Animated.loop(
      Animated.sequence([
        // Phase 1 Stay (holds for 2.8s when user reaches section)
        Animated.delay(2800),
        // Phase 1 Smooth Vanish (350ms)
        Animated.parallel([
          Animated.timing(phase1Opacity, {
            toValue: 0,
            duration: 350,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(phase1TranslateY, {
            toValue: -8,
            duration: 350,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        // Reset Phase 1 transform
        Animated.timing(phase1TranslateY, {
          toValue: 8,
          duration: 0,
          useNativeDriver: true,
        }),

        // Phase 2 Entrance (300ms)
        Animated.parallel([
          Animated.timing(phase2Opacity, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(phase2TranslateY, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        // Phase 2 Stay (holds for 1.85s)
        Animated.delay(1850),
        // Phase 2 Smooth Vanish (350ms)
        Animated.parallel([
          Animated.timing(phase2Opacity, {
            toValue: 0,
            duration: 350,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(phase2TranslateY, {
            toValue: -8,
            duration: 350,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        // Reset Phase 2 transform
        Animated.timing(phase2TranslateY, {
          toValue: 8,
          duration: 0,
          useNativeDriver: true,
        }),

        // Phase 1 Entrance back (350ms)
        Animated.parallel([
          Animated.timing(phase1Opacity, {
            toValue: 1,
            duration: 350,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(phase1TranslateY, {
            toValue: 0,
            duration: 350,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    animsRef.current.wonderMotion = wonderMotion;
    wonderMotion.start();

    return () => {
      wonderMotion.stop();
      cloudDriftLoop.stop();
      cloudBobLoop.stop();
    };
  }, [isInView]);

  const brandName = primaryBrand?.name || theme.festName;
  const brandImage = primaryBrand?.image;

  return (
    <View style={styles.festUpperDeck}>
      {/* ── CONTINUOUS MINIMAL CLOUD BACKGROUND ── */}
      <View style={styles.festCloudTrackContainer} pointerEvents="none">
        <Animated.View
          style={[
            styles.festCloudMovingTrack,
            {
              transform: [
                { translateX: cloudTranslateX },
                { translateY: cloudBob },
              ],
            },
          ]}
        >
          {/* Dual tracks (360px each) for seamless infinite wrap */}
          {[0, 360].map((trackOffset, trackIdx) => (
            <View key={`cloud-track-${trackIdx}`} style={[styles.festCloudSingleTrack, { left: trackOffset }]}>
              {/* Cloud 1 (Top Left) */}
              <View style={[styles.festCloudItem, { left: 24, top: 8, opacity: 0.55 }]}>
                <Svg width={68} height={26} viewBox="0 0 68 26" fill="none">
                  <Path
                    d="M15 22h38a8 8 0 0 0 1.5-15.8A11 11 0 0 0 34 2a9.5 9.5 0 0 0-16 7A7.5 7.5 0 0 0 15 22z"
                    fill="#FFFFFF"
                  />
                </Svg>
              </View>

              {/* Cloud 2 (Bottom Mid) */}
              <View style={[styles.festCloudItem, { left: 135, top: 48, opacity: 0.4 }]}>
                <Svg width={84} height={24} viewBox="0 0 84 24" fill="none">
                  <Path
                    d="M12 20h60a7.5 7.5 0 0 0 1.2-14.8A10 10 0 0 0 54 2a8.5 8.5 0 0 0-14 4A7.5 7.5 0 0 0 26 4a7 7 0 0 0-13 4A6.5 6.5 0 0 0 12 20z"
                    fill="#FFFFFF"
                  />
                </Svg>
              </View>

              {/* Cloud 3 (Top Right) */}
              <View style={[styles.festCloudItem, { left: 245, top: 12, opacity: 0.65 }]}>
                <Svg width={60} height={22} viewBox="0 0 60 22" fill="none">
                  <Path
                    d="M13 18h34a7 7 0 0 0 1-13.8A9 9 0 0 0 31 2a7.5 7.5 0 0 0-13 4.5A6 6 0 0 0 13 18z"
                    fill="#FFFFFF"
                  />
                </Svg>
              </View>

              {/* Cloud 4 (Bottom Right Whisper) */}
              <View style={[styles.festCloudItem, { left: 310, top: 54, opacity: 0.35 }]}>
                <Svg width={46} height={18} viewBox="0 0 46 18" fill="none">
                  <Path
                    d="M10 15h26a5.5 5.5 0 0 0 1-10.8A7 7 0 0 0 24 2a6 6 0 0 0-10 3.5A5 5 0 0 0 10 15z"
                    fill="#FFFFFF"
                  />
                </Svg>
              </View>
            </View>
          ))}
        </Animated.View>
      </View>

      {/* ── PHASE 1: FEST TITLE + DISCOUNT (3.5 SECONDS) ── */}
      <Animated.View
        style={[
          styles.festMotionCenterContent,
          {
            opacity: phase1Opacity,
            transform: [{ translateY: phase1TranslateY }],
          },
        ]}
        pointerEvents="none"
      >
        <View style={styles.festMotionTitleRow}>
          <Text style={[styles.festSparkle, { color: theme.titleColor }]}>✦</Text>
          <Text style={[styles.festMainTitle, { color: theme.titleColor }]}>
            {theme.festName}
          </Text>
          <Text style={[styles.festWord, { color: theme.festColor }]}>
            fest
          </Text>
          <Text style={[styles.festSparkleSmall, { color: theme.titleColor }]}>✦</Text>
        </View>
        <Text style={[styles.festMotionSubtitle, { color: theme.subtitleColor }]}>
          {discountTag}
        </Text>
      </Animated.View>

      {/* ── PHASE 2: POWERED BY : XYZ (2.5 SECONDS) ── */}
      <Animated.View
        style={[
          styles.festMotionCenterContent,
          {
            opacity: phase2Opacity,
            transform: [{ translateY: phase2TranslateY }],
          },
        ]}
        pointerEvents="none"
      >
        <View style={styles.festPoweredByRow}>
          <Text style={[styles.festPoweredByLabel, { color: theme.subtitleColor }]}>
            Powered by :
          </Text>
          <View style={styles.festPoweredByBrandBox}>
            {brandImage ? (
              <Image
                source={{ uri: brandImage }}
                style={styles.festPoweredByBrandLogo}
                contentFit="cover"
              />
            ) : null}
            <Text style={[styles.festPoweredByBrandName, { color: theme.titleColor }]}>
              {brandName.toUpperCase()}
            </Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
});

/* ── FEST HERO DEALS SLIDER (SHOWS ALL PRODUCTS IN THE SECTION) ── */
interface FestHeroDealSliderProps {
  products: CuratedEssentialItem[];
  theme: (typeof CATEGORY_STRIPE_THEMES)[string];
  onPress: (product: CuratedEssentialItem, bgColor: string) => void;
  isInView?: boolean;
}

const HERO_CARD_WIDTH = 120;

const FestHeroDealSlider = React.memo(({
  products,
  theme,
  onPress,
  isInView = false,
}: FestHeroDealSliderProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const sliderRef = useRef<ScrollView>(null);
  const isInteractingRef = useRef(false);

  // Auto-advance slide every 2.8s only when section is in view
  useEffect(() => {
    if (!isInView || products.length <= 1) return;
    const interval = setInterval(() => {
      if (isInteractingRef.current) return;
      setCurrentIndex((prev) => {
        const next = (prev + 1) % products.length;
        sliderRef.current?.scrollTo({ x: next * HERO_CARD_WIDTH, animated: true });
        return next;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, [isInView, products.length]);

  const currentProduct = products[currentIndex] || products[0];
  const oldPrice = Math.round(currentProduct.price * 1.35);

  return (
    <TouchableOpacity
      style={styles.festHeroCard}
      activeOpacity={0.88}
      onPress={() => onPress(currentProduct, theme.productsBg)}
    >
      <View style={styles.festHeroTopDealsRow}>
        <Text style={[styles.festHeroDiamond, { color: theme.titleColor }]}>✧</Text>
        <Text style={[styles.festHeroTopText, { color: theme.titleColor }]}>Top</Text>
        <Text style={[styles.festHeroDiamond, { color: theme.titleColor }]}>✧</Text>
      </View>
      <Text style={[styles.festHeroDealsWord, { color: theme.titleColor }]}>DEALS</Text>

      {/* Mini dots indicator */}
      {products.length > 1 && (
        <View style={styles.festHeroDotsRow}>
          {products.slice(0, 5).map((_, dIdx) => (
            <View
              key={`deal-dot-${dIdx}`}
              style={[
                styles.festHeroDot,
                dIdx === (currentIndex % 5)
                  ? [styles.festHeroDotActive, { backgroundColor: theme.titleColor }]
                  : styles.festHeroDotInactive,
              ]}
            />
          ))}
        </View>
      )}

      {/* Horizontal Sliding Products Container */}
      <View style={styles.festHeroSliderWrap}>
        <ScrollView
          ref={sliderRef}
          horizontal
          pagingEnabled
          snapToInterval={HERO_CARD_WIDTH}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onTouchStart={() => { isInteractingRef.current = true; }}
          onTouchEnd={() => { isInteractingRef.current = false; }}
          onMomentumScrollEnd={(e) => {
            isInteractingRef.current = false;
            const idx = Math.round(e.nativeEvent.contentOffset.x / HERO_CARD_WIDTH);
            if (idx >= 0 && idx < products.length) {
              setCurrentIndex(idx);
            }
          }}
          style={styles.festHeroScrollView}
        >
          {products.map((p, pIdx) => (
            <View key={p.id || `deal-slide-${pIdx}`} style={styles.festHeroSlideItem}>
              <Image
                source={{ uri: p.image }}
                style={styles.festHeroImg}
                contentFit="contain"
                transition={0}
              />
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Overlapping Price Badge at bottom right (dynamically updates with active product) */}
      <View style={[styles.festHeroPriceBadge, { backgroundColor: theme.heroBadgeBg }]}>
        <Text style={styles.festHeroPriceStrikethrough}>
          ₹{oldPrice.toLocaleString('en-IN')}
        </Text>
        <Text style={styles.festHeroPriceNow}>
          ₹{currentProduct.price.toLocaleString('en-IN')}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

/* ── REUSABLE MEMOIZED CURATED CATEGORY GROUP SECTION ── */
interface CuratedCategoryGroupProps {
  sectionTitle: string;
  brands: CuratedBrandPartner[];
  essentialsTitle: string;
  essentials: CuratedEssentialItem[];
  categoryId: string;
  previousSectionBg?: string;
  isFavorite: (id: string) => boolean;
  onProductPress: (p: MallProduct, bgColor?: string) => void;
  onProductHold: (p: MallProduct, layout: OriginLayout | null) => void;
  onToggleWishlist: (id: string) => void;
  onProductShare?: (p: MallProduct) => void;
  onCategoryPress: (category: string, brand?: string, bgColor?: string, isSpecial?: boolean, showcaseBrands?: string[]) => void;
  onSectionLayout?: (themeKey: string, relativeY: number, height: number) => void;
  customTheme?: CategoryStripeTheme;
  customThemeKey?: string;
  isTablet?: boolean;
  mScale?: number;
  rewardsVersion?: number;
}

const CuratedCategoryGroupSection = React.memo(({
  sectionTitle,
  brands,
  essentialsTitle,
  essentials,
  categoryId,
  previousSectionBg,
  isFavorite,
  onProductPress,
  onProductHold,
  onToggleWishlist,
  onProductShare,
  onCategoryPress,
  onSectionLayout,
  customTheme,
  customThemeKey,
  isTablet = false,
  mScale = 1,
  rewardsVersion = 0,
}: CuratedCategoryGroupProps) => {
  const sTitle = sectionTitle.toLowerCase();
  let themeKey = customThemeKey || 'beauty';
  if (!customThemeKey) {
    if (sTitle.includes('fashion')) themeKey = 'fashion';
    else if (sTitle.includes('bag')) themeKey = 'bags';
    else if (sTitle.includes('shoe')) themeKey = 'shoeswear';
    else if (sTitle.includes('perfume')) themeKey = 'perfumes';
  }
  const theme = customTheme || CATEGORY_STRIPE_THEMES[themeKey] || CATEGORY_STRIPE_THEMES.beauty;
  const brandNames = brands.map((b) => b.name);
  // Only this section re-renders when its own visibility (or screenActive while visible) changes.
  const isInView = useFestVisible(themeKey);

  // Top Deals item (Left hero card)
  const topDeal = essentials[0] || {
    id: `fest-deal-${categoryId}`,
    title: `${theme.festName} Top Deal`,
    price: 699,
    image: brands[0]?.image || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
    category: categoryId,
    rating: 0,
    ciText: '+70 CI',
    brand: brands[0]?.name || theme.festName,
    rewardBadge: 'TOP DEAL',
  };

  const cleanBadgeText = (text?: string, fallback = 'UP TO 70% REWARDS') => {
    if (!text) return fallback;
    const numMatch = text.match(/\d+%/);
    if (numMatch) {
      return `UP TO ${numMatch[0]} REWARDS`;
    }
    return text
      .replace(/^REWARDS\s*/i, '')
      .replace(/^UP\s*TO\s*/i, '')
      .replace(/^UPTO\s*/i, '')
      .trim();
  };

  // 4 Cards for Right 2x2 Grid
  const fourTiles = [
    {
      title: brands[0]?.name || `${theme.festName} Picks`,
      name: brands[0]?.name,
      image: brands[0]?.image || essentials[1]?.image || topDeal.image,
      badgeText: cleanBadgeText(brands[0]?.reward, 'UP TO 70% REWARDS'),
      isBrand: Boolean(brands[0]),
    },
    {
      title: brands[1]?.name || `${theme.festName} Trending`,
      name: brands[1]?.name,
      image: brands[1]?.image || essentials[2]?.image || topDeal.image,
      badgeText: cleanBadgeText(brands[1]?.reward, 'UP TO 60% REWARDS'),
      isBrand: Boolean(brands[1]),
    },
    {
      title: brands[2]?.name || 'Exclusive Edit',
      name: brands[2]?.name,
      image: brands[2]?.image || essentials[3]?.image || topDeal.image,
      badgeText: cleanBadgeText(brands[2]?.reward, 'UP TO 75% REWARDS'),
      isBrand: Boolean(brands[2]),
    },
    {
      title: brands[3]?.name || `${theme.festName} Essentials`,
      name: brands[3]?.name,
      image: brands[3]?.image || essentials[1]?.image || topDeal.image,
      badgeText: brands[3]?.reward ? cleanBadgeText(brands[3].reward, 'UP TO 50% REWARDS') : 'STARTING FROM ₹99',
      isBrand: Boolean(brands[3]),
    },
  ];

  return (
    <View
      style={[styles.curatedGroupSection, isTablet && { marginHorizontal: -28 }]}
      onLayout={(e) => {
        const { y, height } = e.nativeEvent.layout;
        onSectionLayout?.(themeKey, y, height);
      }}
    >
      {/* ── FEST PROMO BANNER (Adopted from Quick-Commerce Fest Layout) ── */}
      <View
        style={[
          styles.festBannerOuterWrap,
          previousSectionBg ? { backgroundColor: previousSectionBg } : null,
        ]}
      >
        <LinearGradient
          colors={theme.bannerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.festBannerCard}
        >
          {/* ── UPPER LAYER: VERTICALLY STRETCHED FULL-WIDTH WONDER MOTION (6-SECOND CYCLE) ── */}
          <FestHeaderMotionArea
            theme={theme}
            primaryBrand={brands[0]}
            discountTag={theme.discountTag}
            isInView={isInView}
          />

          {/* Grid Layout: Left Hero Card ("Top DEALS") + Right 2x2 Grid of Subcategories/Brands */}
          <View style={styles.festContentRow}>
            {/* Left Hero Card ("Top DEALS" Slider showing all products in section) */}
            <FestHeroDealSlider
              products={essentials && essentials.length > 0 ? essentials : [topDeal]}
              theme={theme}
              onPress={(item) => onProductPress(item as any, theme.productsBg)}
              isInView={isInView}
            />

            {/* Right 2x2 Grid */}
            <View style={styles.festGridContainer}>
              {fourTiles.map((tile, idx) => (
                <TouchableOpacity
                  key={`fest-tile-${idx}`}
                  style={styles.festTileCard}
                  activeOpacity={0.88}
                  onPress={() => {
                    if (tile.isBrand && tile.name) {
                      onCategoryPress(categoryId, tile.name, theme.productsBg, true, brandNames);
                    } else {
                      onCategoryPress(categoryId, undefined, theme.productsBg, true, brandNames);
                    }
                  }}
                >
                  <Text style={styles.festTileTitle} numberOfLines={2}>
                    {tile.title}
                  </Text>
                  <View style={styles.festTileImgWrap}>
                    <Image
                      source={{ uri: tile.image }}
                      style={styles.festTileImg}
                      contentFit="contain"
                      transition={0}
                    />
                  </View>
                  <View style={[styles.festTileStrip, { backgroundColor: theme.cardStripBg }]}>
                    <Text style={styles.festTileStripText} numberOfLines={1}>
                      {tile.badgeText}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Essentials Products Container with 10% theme tint + 90% white background till next strip */}
      <View
        style={[
          styles.curatedProductsSection,
          isTablet && { paddingHorizontal: 28, paddingTop: 22, paddingBottom: 32 },
          {
            backgroundColor: theme.productsBg,
          },
        ]}
      >
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, isTablet && { fontSize: Math.round(19 * mScale) }]}>{essentialsTitle}</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => onCategoryPress(categoryId, undefined, theme.productsBg, true, brandNames)}>
            <Text style={[styles.viewAllBtn, isTablet && { fontSize: Math.round(13.5 * mScale) }]}>See All →</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.gridContainer}>
          {chunkProducts(essentials, isTablet ? 3 : 2).map((rowItems, rowIndex) => {
            const cols = isTablet ? 3 : 2;
            return (
              <View key={`row-${rowIndex}`} style={[styles.gridRow, isTablet && { gap: 16, marginBottom: 18 }]}>
                {rowItems.map((item) => (
                  <MemoizedCuratedEssentialCard
                    key={item.id}
                    item={item}
                    isFav={isFavorite(item.id)}
                    bgColor={theme.productsBg}
                    onPress={onProductPress}
                    onHold={onProductHold}
                    onToggleWishlist={onToggleWishlist}
                    onShare={onProductShare}
                    isTablet={isTablet}
                    mScale={mScale}
                    rewardsVersion={rewardsVersion}
                  />
                ))}
                {Array.from({ length: Math.max(0, cols - rowItems.length) }).map((_, emptyIdx) => (
                  <View key={`empty-${emptyIdx}`} style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
                ))}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
});

/* ── ISOLATED HERO BANNER CAROUSEL COMPONENT ── */
interface MallHeroBannerCarouselProps {
  isActive: boolean;
  onCategoryPress: (id: string) => void;
  isTablet?: boolean;
  mScale?: number;
}

const CHRISTMAS_SANTA_SCOOTER = require('../../assets/images/cikka-christmas-santa-scooter.png');

const DUST_PARTICLE_COUNT = 8;
const DUST_PHASES = Array.from({ length: DUST_PARTICLE_COUNT }, (_, i) => i / DUST_PARTICLE_COUNT);

const ScooterSmokePuff = React.memo(({
  masterProgress,
  phase,
  size,
  bottom,
  leftOffset = 18,
  spreadY = 0,
}: {
  masterProgress: { value: number };
  phase: number;
  size: number;
  bottom: number;
  leftOffset?: number;
  spreadY?: number;
}) => {
  const puffStyle = useAnimatedStyle(() => {
    const raw = masterProgress.value + phase;
    const p = raw >= 1 ? raw - Math.floor(raw) : raw;
    const translateX = 4 - p * 86;
    const translateY = -p * (9 + spreadY);
    const scale = 1.0 - p * 0.45;
    const opacity =
      p < 0.08
        ? (p / 0.08) * 0.88
        : p < 0.65
          ? 0.88 - ((p - 0.08) / 0.57) * 0.43
          : Math.max(0, ((1 - p) / 0.35) * 0.45);

    return {
      opacity,
      transform: [{ translateX }, { translateY }, { scale }],
    };
  });

  const dotMain = Math.max(3, Math.round(size * 0.3));
  const dotMid = Math.max(2, Math.round(size * 0.2));
  const dotTiny = 2;

  return (
    <Reanimated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: leftOffset,
          bottom,
        },
        puffStyle,
      ]}
    >
      <View
        style={{
          width: dotMain,
          height: dotMain,
          borderRadius: dotMain / 2,
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: -3,
          left: 4,
          width: dotMid,
          height: dotMid,
          borderRadius: dotMid / 2,
          backgroundColor: 'rgba(24, 24, 27, 0.68)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: -2,
          left: -4,
          width: dotTiny,
          height: dotTiny,
          borderRadius: 1,
          backgroundColor: 'rgba(39, 39, 42, 0.58)',
        }}
      />
    </Reanimated.View>
  );
});

const MallHeroBannerCarousel = React.memo(({
  isActive,
  onCategoryPress,
  isTablet = false,
  mScale = 1,
}: MallHeroBannerCarouselProps) => {
  const bannerHeight = isTablet ? Math.round(166 * mScale) : 148;
  const santaSize = isTablet ? Math.round(162 * mScale) : 142;

  const windTrailAnim = useState(() => new Animated.Value(0))[0];

  const scooterExitX = useSharedValue(0);
  const scooterExitOpacity = useSharedValue(1);
  const bigCloudScale = useSharedValue(0.2);
  const bigCloudOpacity = useSharedValue(0);
  const dustMasterProgress = useSharedValue(0);

  useEffect(() => {
    if (!isActive) {
      windTrailAnim.stopAnimation();
      cancelAnimation(scooterExitX);
      cancelAnimation(scooterExitOpacity);
      cancelAnimation(bigCloudScale);
      cancelAnimation(bigCloudOpacity);
      cancelAnimation(dustMasterProgress);
      scooterExitX.value = 0;
      scooterExitOpacity.value = 1;
      bigCloudScale.value = 0.2;
      bigCloudOpacity.value = 0;
      dustMasterProgress.value = 0;
      return;
    }

    let windLoop: Animated.CompositeAnimation | null = null;
    // Start hero ambient loops right after the tab switch frame paints (zero parent re-render)
    const startTimer = setTimeout(() => {
      scooterExitX.value = 0;
      scooterExitOpacity.value = 1;
      bigCloudScale.value = 0.2;
      bigCloudOpacity.value = 0;
      dustMasterProgress.value = 0;

      dustMasterProgress.value = withRepeat(
        withTiming(1, { duration: 950, easing: ReanimatedEasing.linear }),
        -1,
        false
      );

      scooterExitX.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 5000, easing: ReanimatedEasing.linear }),
          withTiming(280, { duration: 900, easing: ReanimatedEasing.in(ReanimatedEasing.cubic) }),
          withTiming(-120, { duration: 0 }),
          withTiming(-120, { duration: 4450, easing: ReanimatedEasing.linear }),
          withTiming(0, { duration: 700, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) })
        ),
        -1,
        false
      );

      scooterExitOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 5550, easing: ReanimatedEasing.linear }),
          withTiming(0, { duration: 300, easing: ReanimatedEasing.out(ReanimatedEasing.quad) }),
          withTiming(0, { duration: 4500, easing: ReanimatedEasing.linear }),
          withTiming(1, { duration: 450, easing: ReanimatedEasing.in(ReanimatedEasing.quad) }),
          withTiming(1, { duration: 250, easing: ReanimatedEasing.linear })
        ),
        -1,
        false
      );

      bigCloudScale.value = withRepeat(
        withSequence(
          withTiming(0.75, { duration: 6050, easing: ReanimatedEasing.linear }),
          withTiming(1.0, { duration: 500, easing: ReanimatedEasing.out(ReanimatedEasing.back(1.2)) }),
          withTiming(1.0, { duration: 3300, easing: ReanimatedEasing.linear }),
          withTiming(0.88, { duration: 500, easing: ReanimatedEasing.in(ReanimatedEasing.quad) }),
          withTiming(0.75, { duration: 700, easing: ReanimatedEasing.linear })
        ),
        -1,
        false
      );

      bigCloudOpacity.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 6050, easing: ReanimatedEasing.linear }),
          withTiming(1, { duration: 450, easing: ReanimatedEasing.out(ReanimatedEasing.quad) }),
          withTiming(1, { duration: 3350, easing: ReanimatedEasing.linear }),
          withTiming(0, { duration: 500, easing: ReanimatedEasing.in(ReanimatedEasing.quad) }),
          withTiming(0, { duration: 700, easing: ReanimatedEasing.linear })
        ),
        -1,
        false
      );

      windLoop = Animated.loop(
        Animated.timing(windTrailAnim, {
          toValue: 1,
          duration: 950,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      windLoop.start();
    }, 140);

    return () => {
      clearTimeout(startTimer);
      windLoop?.stop();
      cancelAnimation(scooterExitX);
      cancelAnimation(scooterExitOpacity);
      cancelAnimation(bigCloudScale);
      cancelAnimation(bigCloudOpacity);
      cancelAnimation(dustMasterProgress);
    };
  }, [isActive, windTrailAnim, scooterExitX, scooterExitOpacity, bigCloudScale, bigCloudOpacity, dustMasterProgress]);

  const scooterExitStyle = useAnimatedStyle(() => ({
    opacity: scooterExitOpacity.value,
    transform: [{ translateX: scooterExitX.value }],
  }));

  const bigCloudStyle = useAnimatedStyle(() => ({
    opacity: bigCloudOpacity.value,
    transform: [{ scale: bigCloudScale.value }],
  }));

  const windTranslateX = windTrailAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, -24],
  });
  const windOpacity = windTrailAnim.interpolate({
    inputRange: [0, 0.25, 0.8, 1],
    outputRange: [0, 0.75, 0.55, 0],
  });

  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.94}
        onPress={() => onCategoryPress('all')}
        style={[
          styles.festiveHeroOuter,
          {
            height: bannerHeight,
            marginHorizontal: isTablet ? -28 : -16,
            marginTop: 0,
          },
        ]}
      >
        {/* Left festive promo copy */}
        <View
          style={[
            styles.festiveHeroLeft,
            { paddingLeft: isTablet ? 28 : 18 },
          ]}
        >
          <Text
            style={[
              styles.festiveEyebrow,
              isTablet && { fontSize: Math.round(12.5 * mScale) },
            ]}
          >
            Christmas at Cikka
          </Text>
          <Text
            style={[
              styles.festiveHeadline,
              isTablet && {
                fontSize: Math.round(23 * mScale),
                lineHeight: Math.round(27 * mScale),
              },
            ]}
          >
            GIFTS WITH{'\n'}UP TO 40% REWARDS
          </Text>
        </View>

        {/* Right Animated 3D Santa on purple scooter + big smoke cloud sponsor reveal */}
        <View
          style={{
            position: 'relative',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: isTablet ? 20 : 8,
            marginBottom: -4,
            width: santaSize,
            height: santaSize,
          }}
        >
          {/* Sponsored By brand reveal directly on banner after scooter zooms out */}
          <Reanimated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                right: 0,
                width: isTablet ? Math.round(166 * mScale) : 148,
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 5,
              },
              bigCloudStyle,
            ]}
          >
            <Text
              style={{
                fontSize: isTablet ? Math.round(9.5 * mScale) : 9,
                fontWeight: '700',
                color: '#7C3AED',
                letterSpacing: 0.7,
                textTransform: 'uppercase',
                marginBottom: 7,
              }}
            >
              Powered by
            </Text>
            <Text style={{ fontSize: isTablet ? Math.round(17 * mScale) : 16, fontWeight: '800', color: '#4C1D95', letterSpacing: 0.3 }}>
              Cikka Club
            </Text>
          </Reanimated.View>

          <Reanimated.View style={[{ alignItems: 'center', justifyContent: 'center' }, scooterExitStyle]}>
            {/* Continuous trailing black dust particles from rear tire */}
            {DUST_PHASES.map((phase, idx) => (
              <ScooterSmokePuff
                key={`puff_${idx}`}
                masterProgress={dustMasterProgress}
                phase={phase}
                size={idx % 3 === 0 ? 15 : idx % 2 === 0 ? 12 : 10}
                bottom={Math.round(santaSize * 0.05) + (idx % 3) * 3}
                leftOffset={Math.round(santaSize * 0.14)}
                spreadY={(idx % 3) * 4 - 2}
              />
            ))}

            {/* Trailing wind/speed streaks behind rear tire */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                bottom: Math.round(santaSize * 0.1),
                gap: 5,
                opacity: windOpacity,
                transform: [{ translateX: windTranslateX }],
              }}
            >
              <View style={{ width: 22, height: 2.5, borderRadius: 2, backgroundColor: 'rgba(139, 92, 246, 0.32)' }} />
              <View style={{ width: 14, height: 2.5, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.78)', marginLeft: 5 }} />
              <View style={{ width: 18, height: 2.5, borderRadius: 2, backgroundColor: 'rgba(139, 92, 246, 0.24)', marginLeft: 2 }} />
            </Animated.View>

            <Image
              source={CHRISTMAS_SANTA_SCOOTER}
              style={{
                width: santaSize,
                height: santaSize,
              }}
              contentFit="contain"
            />
          </Reanimated.View>
        </View>
      </TouchableOpacity>
    </View>
  );
});

const MallCartBadge = React.memo(() => {
  const { cartCount } = useCart();
  if (cartCount <= 0) return null;
  return (
    <View style={styles.cartBadge}>
      <Text style={styles.badgeText}>{cartCount}</Text>
    </View>
  );
});

const MallSearchInput = React.memo<{
  isActive: boolean;
  isTablet: boolean;
  mScale: number;
  searchValue: string;
  onOpenOverlay: () => void;
  onClearSearch: () => void;
  searchTickerOpacity: Animated.Value;
}>(({
  isActive,
  isTablet,
  mScale,
  searchValue,
  onOpenOverlay,
  onClearSearch,
  searchTickerOpacity,
}) => {
  const hasText = searchValue.trim().length > 0;

  return (
    <>
      <Pressable
        style={styles.searchInputContainer}
        onPress={() => {
          if (!isActive) return;
          onOpenOverlay();
        }}
      >
        {!hasText ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFillObject, { opacity: searchTickerOpacity }]}
          >
            <MallSmartSearchTicker
              isActive={isActive && !hasText}
              fontSize={isTablet ? Math.round(14 * mScale) : undefined}
            />
          </Animated.View>
        ) : (
          <Text
            style={[
              styles.searchInput,
              isTablet && { fontSize: Math.round(14 * mScale) },
              { lineHeight: isTablet ? Math.round(50 * mScale) : 46 },
            ]}
            numberOfLines={1}
          >
            {searchValue}
          </Text>
        )}
      </Pressable>

      {hasText && (
        <Pressable
          accessibilityLabel="Clear search"
          style={({ pressed }) => [styles.searchClearBtn, pressed && { opacity: 0.55 }]}
          onPress={(e) => {
            e.stopPropagation();
            onClearSearch();
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={isTablet ? 18 : 14} height={isTablet ? 18 : 14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
            <Line x1="18" y1="6" x2="6" y2="18" />
            <Line x1="6" y1="6" x2="18" y2="18" />
          </Svg>
        </Pressable>
      )}
    </>
  );
});

const renderHighlightedSuggestionText = (label: string, query: string, fontSize: number) => {
  const q = query.trim();
  if (!q) {
    return (
      <Text style={[styles.searchOverlayRowTextMedium, { fontSize }]} numberOfLines={1}>
        {label}
      </Text>
    );
  }
  const idx = label.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) {
    return (
      <Text style={[styles.searchOverlayRowTextSemi, { fontSize }]} numberOfLines={1}>
        {label}
      </Text>
    );
  }
  const before = label.slice(0, idx);
  const match = label.slice(idx, idx + q.length);
  const after = label.slice(idx + q.length);
  return (
    <Text style={[styles.searchOverlayRowTextSemi, { fontSize }]} numberOfLines={1}>
      {before ? <Text style={styles.searchOverlayRowTextSemi}>{before}</Text> : null}
      <Text style={styles.searchOverlayRowTextMatch}>{match}</Text>
      {after ? <Text style={styles.searchOverlayRowTextSemi}>{after}</Text> : null}
    </Text>
  );
};

function MallScreenInner({ onNavigate, onSelectTab, isActive = true, data }: MallScreenProps) {
  const rewardsConfig = useRewardsConfig(); // single subscription; version passed to memoised cards
  const rewardsVersion = rewardsConfig.version;
  const { appWidth, appHeight } = useResponsiveLayout();
  const isTablet = Math.min(appWidth, appHeight) >= 560;
  const mScale = isTablet
    ? Math.min(1.26, Math.max(1.16, Math.min(appWidth, appHeight) / 620))
    : 1;
  const [search, setSearch] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const deferredSearch = search;
  const [isSearchOverlayOpen, setIsSearchOverlayOpen] = useState(false);
  const navigatingFromSearchRef = useRef(false);
  const closeOverlayNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlaySearchInputRef = useRef<TextInput>(null);
  const searchFocusTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearSearchFocusTimers = useCallback(() => {
    searchFocusTimersRef.current.forEach(clearTimeout);
    searchFocusTimersRef.current = [];
  }, []);

  const focusOverlaySearchInput = useCallback(() => {
    clearSearchFocusTimers();
    overlaySearchInputRef.current?.focus();
    const t1 = setTimeout(() => {
      overlaySearchInputRef.current?.focus();
    }, 80);
    const t2 = setTimeout(() => {
      if (!overlaySearchInputRef.current?.isFocused?.()) {
        overlaySearchInputRef.current?.focus();
      }
    }, 200);
    searchFocusTimersRef.current = [t1, t2];
  }, [clearSearchFocusTimers]);

  useEffect(() => () => clearSearchFocusTimers(), [clearSearchFocusTimers]);
  const searchTickerOpacity = useState(() => new Animated.Value(search ? 0 : 1))[0];

  const openSearchOverlay = useCallback(() => {
    setSearchDraft(search);
    setIsSearchOverlayOpen(true);
  }, [search]);

  const closeSearchOverlayBack = useCallback(() => {
    clearSearchFocusTimers();
    if (closeOverlayNavTimerRef.current) {
      clearTimeout(closeOverlayNavTimerRef.current);
      closeOverlayNavTimerRef.current = null;
    }
    navigatingFromSearchRef.current = false;
    Keyboard.dismiss();
    overlaySearchInputRef.current?.blur();
    setIsSearchOverlayOpen(false);
    setSearchDraft('');
    setSearch('');
    searchTickerOpacity.setValue(1);
  }, [clearSearchFocusTimers, searchTickerOpacity]);

  const closeSearchOverlayAfterNavigation = useCallback(() => {
    if (closeOverlayNavTimerRef.current) {
      clearTimeout(closeOverlayNavTimerRef.current);
      closeOverlayNavTimerRef.current = null;
    }
    let finished = false;
    const finishClose = () => {
      if (finished) return;
      finished = true;
      if (closeOverlayNavTimerRef.current) {
        clearTimeout(closeOverlayNavTimerRef.current);
        closeOverlayNavTimerRef.current = null;
      }
      navigatingFromSearchRef.current = false;
      setIsSearchOverlayOpen(false);
    };

    // Wait for first-time route mount & React Navigation transition to finish
    // so closing the Modal never flashes Cikka Mall underneath.
    InteractionManager.runAfterInteractions(() => {
      requestAnimationFrame(() => {
        closeOverlayNavTimerRef.current = setTimeout(finishClose, 180);
      });
    });

    // Safety fallback in case InteractionManager is delayed
    closeOverlayNavTimerRef.current = setTimeout(finishClose, 850);
  }, []);

  const submitSearchQuery = useCallback(
    (nextText: string) => {
      clearSearchFocusTimers();
      const cleaned = nextText.trim();
      Keyboard.dismiss();
      overlaySearchInputRef.current?.blur();
      setSearchDraft(cleaned);
      setSearch(cleaned);
      searchTickerOpacity.setValue(cleaned ? 0 : 1);
      // Close the overlay on the next frame after search results commit underneath
      // so the default Mall feed never flashes in between.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsSearchOverlayOpen(false);
        });
      });
    },
    [clearSearchFocusTimers, searchTickerOpacity]
  );

  const clearMainSearch = useCallback(() => {
    setSearchDraft('');
    setSearch('');
    searchTickerOpacity.setValue(1);
  }, [searchTickerOpacity]);

  // Auto-dismiss keyboard and close overlay when tab becomes inactive
  useEffect(() => {
    if (!isActive) {
      Keyboard.dismiss();
      overlaySearchInputRef.current?.blur();
      if (!navigatingFromSearchRef.current) {
        setIsSearchOverlayOpen(false);
      }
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
          const rightOffset = Math.max(16, appWidth - (x + width));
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
    return liveCatalogProducts || [];
  }, [liveCatalogProducts]);

  // Full searchable catalog spanning live DB products AND all curated Cikka Mall collections
  // (live DB products always come first so real purchasable SKUs take precedence).
  // Built lazily once search or sorting is used so frame 0 mount stays instant.
  const needsSearchCatalog =
    isSearchOverlayOpen ||
    searchDraft.trim().length > 0 ||
    search.trim().length > 0 ||
    deferredSearch.trim().length > 0 ||
    sortBy !== 'popularity';
  const searchableCatalog = useMemo<MallProduct[]>(() => {
    if (!needsSearchCatalog) return [];
    const combined: MallProduct[] = [];
    const seenIds = new Set<string>();
    const seenSigs = new Set<string>();

    const addItem = (item: MallProduct) => {
      if (!item || !item.id || !item.title) return;
      const idKey = String(item.id).trim().toLowerCase();
      const sigKey = `${(item.brand || '').trim().toLowerCase()}::${(item.title || '').trim().toLowerCase()}`;
      if (seenIds.has(idKey) || (sigKey !== '::' && seenSigs.has(sigKey))) return;
      seenIds.add(idKey);
      if (sigKey !== '::') seenSigs.add(sigKey);
      combined.push(item);
    };

    const essentialToProduct = (e: CuratedEssentialItem): MallProduct => ({
      id: e.id,
      title: e.title,
      brand: e.brand,
      category: e.category,
      price: e.price,
      rating: e.rating || 4.8,
      image: e.image,
      images: [e.image],
    });

    // Real, purchasable seller products only. The hardcoded demo items below are for dev builds with
    // EXPO_PUBLIC_MALL_MOCKS=1 (DEV_MOCK_CATALOG is empty otherwise): they can't be bought, so in a
    // release build they must never show up in search.
    catalogList.forEach(addItem);
    if (DEV_MOCK_CATALOG.length > 0) {
      MALL_PRODUCTS.forEach(addItem);
      TRENDY_PICKS.forEach(addItem);
      BEAUTY_ESSENTIALS.forEach((e) => addItem(essentialToProduct(e)));
      FASHION_ESSENTIALS.forEach((e) => addItem(essentialToProduct(e)));
      BAG_ESSENTIALS.forEach((e) => addItem(essentialToProduct(e)));
      SHOES_ESSENTIALS.forEach((e) => addItem(essentialToProduct(e)));
      PERFUME_ESSENTIALS.forEach((e) => addItem(essentialToProduct(e)));
    }

    return combined;
  }, [catalogList, needsSearchCatalog]);

  const scoreMallProductMatch = useCallback((p: MallProduct, rawQuery: string): number => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return 0;
    const title = (p.title || '').toLowerCase();
    const brand = (p.brand || '').toLowerCase();
    const category = (p.category || '').toLowerCase();
    const sellerCat = (p.sellerBusinessCategory || '').toLowerCase();
    const desc = (p.description || '').toLowerCase();
    const specs = Array.isArray(p.specs) ? p.specs.join(' ').toLowerCase() : '';
    const haystack = `${title} ${brand} ${category} ${sellerCat} ${desc} ${specs}`;

    const tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.every((tok) => haystack.includes(tok))) return 0;

    let score = 1;
    if (brand === q) score = 10;
    else if (title.startsWith(q)) score = 9;
    else if (brand.startsWith(q)) score = 8;
    else if (title.split(/\s+/).some((w) => w.startsWith(q))) score = 7;
    else if (category.startsWith(q)) score = 6;
    else if (title.includes(q)) score = 5;
    else if (brand.includes(q)) score = 4;
    else if (category.includes(q) || sellerCat.includes(q)) score = 3;
    else if (specs.includes(q) || desc.includes(q)) score = 2;
    return score;
  }, []);

  const filteredProducts = useMemo(() => {
    let list: MallProduct[] = [];
    if (deferredSearch.trim()) {
      const q = deferredSearch.trim();
      const scored = searchableCatalog
        .map((p, idx) => ({ product: p, score: scoreMallProductMatch(p, q), idx }))
        .filter((x) => x.score > 0);
      scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
      list = scored.map((x) => x.product);
    } else if (sortBy !== 'popularity') {
      list = [...searchableCatalog];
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
  }, [deferredSearch, sortBy, searchableCatalog, scoreMallProductMatch]);

  const searchOverlaySuggestions = useMemo(() => {
    if (!isSearchOverlayOpen && !searchDraft.trim()) return [];
    const q = searchDraft.trim().toLowerCase();
    type SuggestionItem = {
      key: string;
      label: string;
      subtitle: string;
      image: string;
      type: 'brand' | 'category' | 'product';
      product?: MallProduct;
      categoryId?: string;
    };
    const items: SuggestionItem[] = [];
    const seenLabels = new Set<string>();
    const addSuggestion = (item: SuggestionItem) => {
      const k = item.label.trim().toLowerCase();
      if (!k || seenLabels.has(k)) return;
      seenLabels.add(k);
      items.push(item);
    };

    const getBrandThumb = (brandName: string): string => {
      const bLower = brandName.toLowerCase();
      const matched = searchableCatalog.find(
        (p) => (p.brand || '').toLowerCase() === bLower || (p.brand || '').toLowerCase().includes(bLower)
      );
      return matched?.image || matched?.images?.[0] || '';
    };

    if (!q) {
      // Show a clean, balanced mix of trending brands and popular products without repeating thumbnails
      const seenBrands = new Set<string>();
      const seenImages = new Set<string>();
      for (const bItem of SEARCH_BRANDS) {
        if (items.length >= 6) break;
        const name = (bItem.name || '').trim();
        const thumb = getBrandThumb(name);
        if (!name || seenBrands.has(name.toLowerCase()) || (thumb && seenImages.has(thumb))) continue;
        seenBrands.add(name.toLowerCase());
        if (thumb) seenImages.add(thumb);
        addSuggestion({
          key: `popular_sbrand_${bItem.id}`,
          label: name,
          subtitle: 'Brand',
          image: thumb,
          type: 'brand',
        });
      }
      for (const p of searchableCatalog) {
        if (items.length >= 11) break;
        const thumb = p.image || p.images?.[0] || '';
        if (thumb && seenImages.has(thumb)) continue;
        if (thumb) seenImages.add(thumb);
        addSuggestion({
          key: `popular_prod_${p.id}`,
          label: p.title,
          subtitle: [p.brand, p.category].filter(Boolean).join(' · ') || 'Product',
          image: thumb,
          type: 'product',
          product: p,
        });
      }
      return items;
    }

    // 1. Matching brand autocomplete suggestions first (e.g. "ae" -> "AERAA")
    for (const bItem of SEARCH_BRANDS) {
      const name = (bItem.name || '').trim();
      if (!name) continue;
      if (name.toLowerCase().includes(q) || (bItem.id || '').toLowerCase().includes(q)) {
        addSuggestion({
          key: `brand_s_${bItem.id}`,
          label: name,
          subtitle: 'Brand',
          image: getBrandThumb(name),
          type: 'brand',
        });
      }
    }
    for (const p of searchableCatalog) {
      const b = (p.brand || '').trim();
      if (!b || !b.toLowerCase().includes(q)) continue;
      addSuggestion({
        key: `brand_c_${b}`,
        label: b,
        subtitle: 'Brand',
        image: p.image || p.images?.[0] || '',
        type: 'brand',
      });
    }

    // 2. Matching category suggestions
    for (const c of CATEGORY_ITEMS) {
      const label = (c.label || c.name || c.id || '').trim();
      const id = (c.id || label).trim();
      if (!label || !id) continue;
      if (label.toLowerCase().includes(q) || id.toLowerCase().includes(q)) {
        const thumb = c.bottomImage || c.splitLeftImage || '';
        addSuggestion({
          key: `cat_${id}`,
          label,
          subtitle: 'Category',
          image: thumb,
          type: 'category',
          categoryId: id,
        });
      }
    }

    // 3. Matching product title suggestions across the entire Cikka Mall catalog
    const scored = searchableCatalog
      .map((p, idx) => ({ product: p, score: scoreMallProductMatch(p, q), idx }))
      .filter((x) => x.score > 0);
    scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
    for (const entry of scored) {
      if (items.length >= 12) break;
      const p = entry.product;
      addSuggestion({
        key: `prod_${p.id}`,
        label: p.title,
        subtitle: [p.brand, p.category].filter(Boolean).join(' · ') || 'Product',
        image: p.image || p.images?.[0] || '',
        type: 'product',
        product: p,
      });
    }

    return items.slice(0, 12);
  }, [isSearchOverlayOpen, searchDraft, searchableCatalog, scoreMallProductMatch]);

  const { wishlistCount, isFavorite, toggleWishlist } = useWishlist();

  const { insets } = useResponsive();
  const { onScrollHandler, onScrollEndHandler } = useNavScrollHandlers();

  // Keep fest section activation inside external store so switching tabs NEVER re-renders offscreen fests
  useEffect(() => {
    if (!isActive) {
      festVisibility.setScreenActive(false);
      return;
    }
    const t = setTimeout(() => festVisibility.setScreenActive(true), 160);
    return () => clearTimeout(t);
  }, [isActive]);

  // Gentle 4-stage progressive below-the-fold mount:
  //   stage 0 (immediate): header, search, hero banner, category pills, Featured Privileges (8), Trending (4)
  //   stage 1: Trendy Picks + Beauty Fest
  //   stage 2: Fashion Fest + Bags Fest
  //   stage 3: Shoeswear Fest + Perfumes Fest
  //   stage 4: Dynamic seller category groups
  // Advances gently in idle/background via startTransition so pre-warm never hitches Home,
  // and jumps ahead immediately if the user scrolls close to the bottom.
  const [mountStage, setMountStage] = useState(0);
  const mountStageRef = useRef(0);
  useEffect(() => {
    mountStageRef.current = mountStage;
  }, [mountStage]);

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const scheduleStage = (targetStage: number, delayMs: number) => {
      const id = setTimeout(() => {
        if (cancelled) return;
        InteractionManager.runAfterInteractions(() => {
          if (cancelled || mountStageRef.current >= targetStage) return;
          React.startTransition(() => {
            setMountStage((prev) => (prev < targetStage ? targetStage : prev));
          });
        });
      }, delayMs);
      timers.push(id);
    };

    scheduleStage(1, 220);
    scheduleStage(2, 520);
    scheduleStage(3, 840);
    scheduleStage(4, 1180);

    return () => {
      cancelled = true;
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Viewport visibility tracking for Curated Category Fests (Beauty, Fashion, etc.)
  // Ensures animations (wonder motion & deal slider) only run when the user scrolls to each section
  const visibleFestsRef = useRef<Record<string, boolean>>(festVisibility.getAll());
  const curatedContainerYRef = useRef(0);
  const festOffsetsRef = useRef<Record<string, { relativeY: number; height: number }>>({});
  const lastScrollYRef = useRef(0);
  const lastFestCheckYRef = useRef(-100);

  // Progressive rendering for the full results grid: mount the first cards right away and add
  // more as the user scrolls near them, instead of mounting the whole catalogue at once.
  const GRID_PAGE = 24;
  const [gridLimit, setGridLimit] = useState(GRID_PAGE);
  const gridLimitRef = useRef(GRID_PAGE);
  const filteredCountRef = useRef(0);
  filteredCountRef.current = filteredProducts.length;
  useEffect(() => {
    gridLimitRef.current = GRID_PAGE;
    setGridLimit(GRID_PAGE);
  }, [filteredProducts]);
  const maybeGrowGrid = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (gridLimitRef.current >= filteredCountRef.current) return;
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    if (contentOffset.y + layoutMeasurement.height > contentSize.height - 1600) {
      gridLimitRef.current += GRID_PAGE;
      setGridLimit(gridLimitRef.current);
    }
  }, []);
  const viewportHeightRef = useRef(appHeight || 800);

  const checkFestsInView = useCallback((scrollY: number, viewportHeight: number) => {
    lastScrollYRef.current = scrollY;
    if (viewportHeight > 0) {
      viewportHeightRef.current = viewportHeight;
    }
    const containerTop = curatedContainerYRef.current;
    if (Object.keys(festOffsetsRef.current).length === 0) return;

    let changed = false;
    const nextVisible: Record<string, boolean> = { ...visibleFestsRef.current };

    Object.entries(festOffsetsRef.current).forEach(([key, pos]) => {
      const absTop = containerTop + pos.relativeY;
      const absBottom = absTop + pos.height;
      // In view when user has scrolled to the section:
      // absTop enters viewport (within 60px) and section hasn't scrolled far past (200px below top)
      const inView = (scrollY + viewportHeight >= absTop + 60) && (scrollY <= absBottom + 200);
      if (!!nextVisible[key] !== inView) {
        nextVisible[key] = inView;
        changed = true;
      }
    });

    if (changed) {
      visibleFestsRef.current = nextVisible;
      festVisibility.set({ ...nextVisible });
    }
  }, []);

  const handleFestLayout = useCallback((themeKey: string, relativeY: number, height: number) => {
    festOffsetsRef.current[themeKey] = { relativeY, height };
    checkFestsInView(lastScrollYRef.current, viewportHeightRef.current);
  }, [checkFestsInView]);

  const handleCuratedContainerLayout = useCallback((e: LayoutChangeEvent) => {
    curatedContainerYRef.current = e.nativeEvent.layout.y;
    checkFestsInView(lastScrollYRef.current, viewportHeightRef.current);
  }, [checkFestsInView]);

  const mallHeaderScrollYSV = useSharedValue(0);
  const mallHeaderBgAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(mallHeaderScrollYSV.value, [120, 320], [1, 0], Extrapolation.CLAMP),
  }));

  const handleMainScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollHandler(event);
    maybeGrowGrid(event);
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    const scrollY = contentOffset.y;
    mallHeaderScrollYSV.value = Math.max(0, scrollY);
    // If user scrolls quickly before background stages finish, mount the next stage ahead of them
    if (
      mountStageRef.current < 4 &&
      scrollY + (layoutMeasurement?.height || viewportHeightRef.current) > (contentSize?.height || 0) - 1400
    ) {
      const next = Math.min(4, mountStageRef.current + 1);
      mountStageRef.current = next;
      React.startTransition(() => setMountStage((prev) => (prev < next ? next : prev)));
    }
    if (Math.abs(scrollY - lastFestCheckYRef.current) >= 40) {
      lastFestCheckYRef.current = scrollY;
      const vH = layoutMeasurement?.height || viewportHeightRef.current;
      checkFestsInView(scrollY, vH);
    }
  }, [onScrollHandler, maybeGrowGrid, checkFestsInView, mallHeaderScrollYSV]);

  const handleScrollEndDrag = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollEndHandler();
    const scrollY = event.nativeEvent.contentOffset.y;
    mallHeaderScrollYSV.value = Math.max(0, scrollY);
    const vH = event.nativeEvent.layoutMeasurement?.height || viewportHeightRef.current;
    checkFestsInView(scrollY, vH);
  }, [onScrollEndHandler, checkFestsInView, mallHeaderScrollYSV]);

  const handleMomentumScrollEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollEndHandler();
    const scrollY = event.nativeEvent.contentOffset.y;
    mallHeaderScrollYSV.value = Math.max(0, scrollY);
    const vH = event.nativeEvent.layoutMeasurement?.height || viewportHeightRef.current;
    checkFestsInView(scrollY, vH);
  }, [onScrollEndHandler, checkFestsInView, mallHeaderScrollYSV]);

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
    const cols = isTablet ? 3 : 2;
    const rows = chunkProducts(items, cols);
    return (
      <View style={styles.gridContainer}>
        {rows.map((row, rowIndex) => (
          <View key={`row-${rowIndex}`} style={[styles.gridRow, isTablet && { gap: 16, marginBottom: 18 }]}>
            {row.map((p) => (
              <MemoizedMallProductCard
                key={p.id}
                product={p}
                isFav={isFavorite(p.id)}
                onPress={handleProductPress}
                onHold={handleProductHold}
                onToggleWishlist={toggleWishlist}
                onShare={handleProductShare}
                isTablet={isTablet}
                mScale={mScale}
                rewardsVersion={rewardsVersion}
              />
            ))}
            {Array.from({ length: Math.max(0, cols - row.length) }).map((_, emptyIdx) => (
              <View key={`empty-${emptyIdx}`} style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
            ))}
          </View>
        ))}
      </View>
    );
  }, [isFavorite, handleProductPress, handleProductHold, toggleWishlist, handleProductShare, isTablet, mScale, rewardsVersion]);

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
          rating: p.rating || 0,
          reviews: p.reviews || 0,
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

  /**
   * Dynamically resolves category showcase brands for the dark curated banner ("Earn More on [Category]"):
   * When an admin sets a seller as "Special Seller", their brand dynamically earns a dedicated spot in this dark area!
   */
  const getDynamicCategoryBrands = useCallback(
    (catKey: string, fallbackBrands: CuratedBrandPartner[]): CuratedBrandPartner[] => {
      if (!liveCatalogProducts || liveCatalogProducts.length === 0) return fallbackBrands;

      const specialSellersMap = new Map<string, CuratedBrandPartner>();
      liveCatalogProducts.forEach((p) => {
        if (isSpecialSellerProduct(p)) {
          // Strictly map by seller's onboarded category (businessCategory) first, then fallback to product category
          const rawCat = (p.sellerBusinessCategory || p.category || '').toLowerCase().trim();

          let sellerStripeKey = '';
          const pTitle = (p.title || '').toLowerCase();
          const pBrand = (p.brand || '').toLowerCase();
          if (
            rawCat.includes('fashion') || rawCat.includes('cloth') || rawCat.includes('apparel') ||
            pTitle.includes('linen') || pTitle.includes('shirt') || pTitle.includes('jeans') || pTitle.includes('dress') || pTitle.includes('pant') 
          ) {
            sellerStripeKey = 'fashion';
          } else if (rawCat.includes('cosmetic') || rawCat.includes('beauty') || rawCat.includes('skin') || pTitle.includes('makeup') || pTitle.includes('lipstick')) {
            sellerStripeKey = 'beauty';
          } else if (rawCat.includes('bag') || rawCat.includes('purse') || rawCat.includes('wallet')) {
            sellerStripeKey = 'bags';
          } else if (rawCat.includes('shoe') || rawCat.includes('footwear') || rawCat.includes('sneaker')) {
            sellerStripeKey = 'shoeswear';
          } else if (rawCat.includes('perfume') || rawCat.includes('fragrance') || rawCat.includes('scent')) {
            sellerStripeKey = 'perfumes';
          }

          if (sellerStripeKey === catKey && p.brand) {
            const key = p.brand.trim().toLowerCase();
            if (!specialSellersMap.has(key)) {
              specialSellersMap.set(key, {
                id: `special_live_${key}`,
                name: p.brand.trim(),
                category: p.sellerBusinessCategory || p.category || (catKey === 'fashion' ? 'Fashion' : 'Curated'),
                reward: 'REWARDS UPTO 40%',
                overlayTitle: p.brand.trim().toUpperCase(),
                image: p.image,
              });
            }
          }
        }
      });

      if (specialSellersMap.size === 0) return fallbackBrands;

      const liveSpecialBrands = Array.from(specialSellersMap.values());
      const existingNames = new Set(liveSpecialBrands.map((b) => b.name.toLowerCase()));
      const filteredFallbacks = fallbackBrands.filter((b) => !existingNames.has(b.name.toLowerCase()));
      return [...liveSpecialBrands, ...filteredFallbacks];
    },
    [liveCatalogProducts]
  );

  const dynamicBeautyBrands = useMemo(() => getDynamicCategoryBrands('beauty', BEAUTY_BRANDS), [getDynamicCategoryBrands]);
  const dynamicFashionBrands = useMemo(() => getDynamicCategoryBrands('fashion', FASHION_BRANDS), [getDynamicCategoryBrands]);
  const dynamicBagBrands = useMemo(() => getDynamicCategoryBrands('bags', BAG_BRANDS), [getDynamicCategoryBrands]);
  const dynamicShoesBrands = useMemo(() => getDynamicCategoryBrands('shoeswear', SHOES_BRANDS), [getDynamicCategoryBrands]);
  const dynamicPerfumeBrands = useMemo(() => getDynamicCategoryBrands('perfumes', PERFUME_BRANDS), [getDynamicCategoryBrands]);

  // Dynamic Seller Categories (e.g. Electronics, Home, Watches, etc.)
  // Automatically created and displayed below Perfumes whenever products exist in non-standard categories
  const dynamicCategoryGroups = useMemo(() => {
    if (!catalogList || catalogList.length === 0) return [];

    const groupsMap = new Map<string, {
      canonicalId: string;
      displayName: string;
      products: MallProduct[];
    }>();

    catalogList.forEach((p) => {
      const rawCat = (p.sellerBusinessCategory || p.category || '').trim();
      if (!rawCat || isIgnoredCategory(rawCat) || isStandardCategory(rawCat, p.title)) return;

      const normKey = rawCat.toLowerCase();
      const displayName = rawCat.charAt(0).toUpperCase() + rawCat.slice(1);

      if (!groupsMap.has(normKey)) {
        groupsMap.set(normKey, {
          canonicalId: rawCat,
          displayName,
          products: [],
        });
      }
      groupsMap.get(normKey)!.products.push(p);
    });

    const groups: {
      categoryId: string;
      sectionTitle: string;
      essentialsTitle: string;
      themeKey: string;
      theme: CategoryStripeTheme;
      brands: CuratedBrandPartner[];
      essentials: CuratedEssentialItem[];
    }[] = [];

    let paletteIdx = 0;
    groupsMap.forEach((g, normKey) => {
      if (g.products.length === 0) return;

      const themeKey = `dynamic_${normKey}`;
      const theme = getDynamicCategoryTheme(g.displayName, paletteIdx++);

      const brandMap = new Map<string, CuratedBrandPartner>();
      g.products.forEach((p) => {
        if (p.brand && p.brand.trim()) {
          const bName = p.brand.trim();
          const bKey = bName.toLowerCase();
          if (!brandMap.has(bKey)) {
            brandMap.set(bKey, {
              id: `dyn_brand_${normKey}_${bKey}`,
              name: bName,
              category: g.displayName,
              reward: p.multiplier ? `UP TO ${p.multiplier * 4}% REWARDS` : 'UP TO 50% REWARDS',
              overlayTitle: bName.toUpperCase(),
              image: p.image,
            });
          }
        }
      });

      const brands = Array.from(brandMap.values());

      const essentials: CuratedEssentialItem[] = g.products.map((p) => ({
        id: p.id,
        rewardBadge: p.multiplier ? `${p.multiplier}X Points` : 'TOP DEAL',
        brand: p.brand,
        title: p.title,
        price: p.price,
        rating: p.rating || 0,
        reviews: p.reviews || 0,
        image: p.image,
        category: p.category,
        ciText: `+${Math.round(p.price * 0.1)} CI`,
      }));

      groups.push({
        categoryId: g.canonicalId,
        sectionTitle: `Earn More on ${g.displayName}`,
        essentialsTitle: `${g.displayName} Essentials`,
        themeKey,
        theme,
        brands,
        essentials,
      });
    });

    return groups;
  }, [catalogList]);

  // Smart brand-interleaving + strict global deduplication across the entire Cikka Mall scroll
  const curatedMallFeed = useMemo(() => {
    const interleaveByBrand = <T,>(items: T[], getBrand: (item: T) => string | undefined): T[] => {
      if (!items || items.length <= 1) return items || [];
      const buckets = new Map<string, T[]>();
      items.forEach((item) => {
        const key = (getBrand(item) || 'other').trim().toLowerCase() || 'other';
        const arr = buckets.get(key);
        if (arr) arr.push(item);
        else buckets.set(key, [item]);
      });
      const queues = Array.from(buckets.values());
      const result: T[] = [];
      let hasMore = true;
      while (hasMore) {
        hasMore = false;
        for (const q of queues) {
          if (q.length > 0) {
            result.push(q.shift()!);
            hasMore = true;
          }
        }
      }
      return result;
    };

    const seenIds = new Set<string>();
    const seenSignatures = new Set<string>();

    const isSeen = (item: { id: string; brand?: string; title?: string }) => {
      const idKey = String(item.id || '').trim().toLowerCase();
      const sigKey = `${(item.brand || '').trim().toLowerCase()}::${(item.title || '').trim().toLowerCase()}`;
      return (idKey && seenIds.has(idKey)) || (sigKey !== '::' && seenSignatures.has(sigKey));
    };

    const markSeen = (item: { id: string; brand?: string; title?: string }) => {
      const idKey = String(item.id || '').trim().toLowerCase();
      const sigKey = `${(item.brand || '').trim().toLowerCase()}::${(item.title || '').trim().toLowerCase()}`;
      if (idKey) seenIds.add(idKey);
      if (sigKey !== '::') seenSignatures.add(sigKey);
    };

    const takeUnique = <T extends { id: string; brand?: string; title?: string }>(
      candidates: T[],
      limit: number,
    ): T[] => {
      const mixed = interleaveByBrand(candidates, (p) => p.brand);
      const picked: T[] = [];
      for (const item of mixed) {
        if (picked.length >= limit) break;
        if (isSeen(item)) continue;
        markSeen(item);
        picked.push(item);
      }
      return picked;
    };

    const trendingSource =
      liveTrendingProducts && liveTrendingProducts.length >= 2
        ? liveTrendingProducts
        : catalogList;
    const trendingItems = takeUnique(trendingSource, 4);

    const trendyPickItems = takeUnique(catalogList, 8);

    const pickEssentials = (
      catId: string,
      fallback: CuratedEssentialItem[],
      brandNames: string[],
    ): CuratedEssentialItem[] => {
      const candidates = getLiveCategoryEssentials(catId, fallback, brandNames);
      const picked = takeUnique(candidates, 8);
      if (picked.length < 8) {
        const extra = takeUnique(fallback, 8 - picked.length);
        picked.push(...extra);
      }
      return picked;
    };

    const beautyEssentials = pickEssentials('Cosmetic', BEAUTY_ESSENTIALS, dynamicBeautyBrands.map((b) => b.name));
    const fashionEssentials = pickEssentials('Fashion', FASHION_ESSENTIALS, dynamicFashionBrands.map((b) => b.name));
    const bagEssentials = pickEssentials('Bags', BAG_ESSENTIALS, dynamicBagBrands.map((b) => b.name));
    const shoesEssentials = pickEssentials('Shoeswear', SHOES_ESSENTIALS, dynamicShoesBrands.map((b) => b.name));
    const perfumeEssentials = pickEssentials('Perfumes', PERFUME_ESSENTIALS, dynamicPerfumeBrands.map((b) => b.name));

    const dedupedDynamicGroups = dynamicCategoryGroups
      .map((group) => ({
        ...group,
        essentials: takeUnique(group.essentials, 8),
      }))
      .filter((group) => group.essentials.length > 0);

    return {
      trendingItems,
      trendyPickItems,
      beautyEssentials,
      fashionEssentials,
      bagEssentials,
      shoesEssentials,
      perfumeEssentials,
      dedupedDynamicGroups,
    };
  }, [
    liveTrendingProducts,
    catalogList,
    getLiveCategoryEssentials,
    dynamicBeautyBrands,
    dynamicFashionBrands,
    dynamicBagBrands,
    dynamicShoesBrands,
    dynamicPerfumeBrands,
    dynamicCategoryGroups,
  ]);

  return (
    <View style={styles.screenContainer}>
      {/* Main Catalog View */}
      <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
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

        {/* ── 1. FIXED/STICKY HEADER + SEARCH BAR (Unified safe-area + smooth opacity fade to white) ── */}
        <View
          style={[
            styles.fixedHeaderContainer,
            {
              paddingTop: (insets.top || 24) + (isTablet ? 8 : 4),
              paddingBottom: isTablet ? 14 : 12,
            },
            isTablet && { paddingHorizontal: 28 },
          ]}
        >
          {deferredSearch.trim().length === 0 && sortBy === 'popularity' && (
            <Reanimated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                mallHeaderBgAnimatedStyle,
              ]}
            >
              <LinearGradient
                colors={['#E4D8FC', '#E4D8FC']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />
            </Reanimated.View>
          )}
          <View>
            {/* Header Bar */}
            <View style={styles.headerBar}>
              <View style={styles.headerTitleWrap}>
                <Text style={[styles.headerMainTitle, isTablet && { fontSize: Math.round(25 * mScale) }]}>Cikka Mall</Text>
                <Text style={[styles.headerSubTitle, isTablet && { fontSize: Math.round(13 * mScale) }]}>Credit card exclusives</Text>
              </View>

              <View style={[styles.headerIconsRow, isTablet && { gap: 14 }]}>
                {/* Wishlist Button (Outline Heart + Red Badge) */}
                <TouchableOpacity hitSlop={hitSlopFor(38)}
                  style={[
                    styles.headerIconBtn,
                    isTablet && {
                      width: Math.round(40 * mScale),
                      height: Math.round(40 * mScale),
                      borderRadius: Math.round(20 * mScale),
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={handleWishlistPress}
                >
                  <Svg
                    width={isTablet ? Math.round(22 * mScale) : 22}
                    height={isTablet ? Math.round(22 * mScale) : 22}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#240A4C"
                    strokeWidth={2.1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </Svg>
                  {wishlistCount > 0 && (
                    <View style={styles.wishlistBadge}>
                      <Text style={styles.badgeText}>{wishlistCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Shopping Bag Button (Outline Bag + Purple Badge) */}
                <TouchableOpacity hitSlop={hitSlopFor(38)}
                  style={[
                    styles.headerIconBtn,
                    isTablet && {
                      width: Math.round(40 * mScale),
                      height: Math.round(40 * mScale),
                      borderRadius: Math.round(20 * mScale),
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={handleCartPress}
                >
                  <Svg
                    width={isTablet ? Math.round(21 * mScale) : 21}
                    height={isTablet ? Math.round(21 * mScale) : 21}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#240A4C"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <Line x1="3" y1="6" x2="21" y2="6" />
                    <Path d="M16 10a4 4 0 0 1-8 0" />
                  </Svg>
                  <MallCartBadge />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Bar with Filter Sliders & Smart Animated Ticker */}
            <View style={[styles.searchBarOuter, { marginTop: isTablet ? 16 : 12 }]}>
              <View
                style={[
                  styles.searchBarInner,
                  isTablet && { height: Math.round(50 * mScale), borderRadius: 22, paddingHorizontal: 18 },
                ]}
              >
                <View style={styles.searchBarLeftClickArea}>
                  <TouchableOpacity accessibilityLabel="Search"
                    activeOpacity={0.7}
                    onPress={() => {
                      if (isActive) openSearchOverlay();
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Svg
                      width={isTablet ? Math.round(18 * mScale) : 18}
                      height={isTablet ? Math.round(18 * mScale) : 18}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth={2.2}
                    >
                      <Circle cx={11} cy={11} r={8} />
                      <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </Svg>
                  </TouchableOpacity>

                  <MallSearchInput
                    isActive={isActive}
                    isTablet={isTablet}
                    mScale={mScale}
                    searchValue={search}
                    onOpenOverlay={openSearchOverlay}
                    onClearSearch={clearMainSearch}
                    searchTickerOpacity={searchTickerOpacity}
                  />
                </View>

                <TouchableOpacity accessibilityLabel="Filter" hitSlop={hitSlopFor(32)}
                  ref={filterBtnRef}
                  style={[
                    styles.filterBtn,
                    isTablet && { width: 38, height: 38 },
                    sortBy !== 'popularity' && styles.filterBtnActive,
                  ]}
                  activeOpacity={0.75}
                  onPress={toggleFilterDropdown}
                >
                  <Svg
                    width={isTablet ? Math.round(16 * mScale) : 16}
                    height={isTablet ? Math.round(16 * mScale) : 16}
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
          </View>
        </View>

        {/* Full-Screen Autocomplete Search Overlay (mounted lazily only when open) */}
        {isSearchOverlayOpen && (
          <Modal
            visible
            animationType="none"
            transparent
            statusBarTranslucent
            navigationBarTranslucent
            onShow={focusOverlaySearchInput}
            onRequestClose={closeSearchOverlayBack}
          >
          <View
            style={[
              styles.searchOverlayRoot,
              { paddingTop: (insets.top || 24) + (isTablet ? 12 : 8) },
            ]}
          >
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <View
              style={[
                styles.searchOverlayHeader,
                isTablet && { paddingHorizontal: 28 },
              ]}
            >
              <View
                style={[
                  styles.searchOverlayBar,
                  isTablet && { height: Math.round(52 * mScale), borderRadius: 16 },
                ]}
              >
                <TouchableOpacity accessibilityLabel="Go back"
                  onPress={closeSearchOverlayBack}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.65}
                  style={styles.searchOverlayBackBtn}
                >
                  <Svg
                    width={isTablet ? 22 : 20}
                    height={isTablet ? 22 : 20}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M15 18l-6-6 6-6" />
                  </Svg>
                </TouchableOpacity>

                <TextInput
                  ref={overlaySearchInputRef}
                  autoFocus
                  style={[
                    styles.searchOverlayInput,
                    isTablet && { fontSize: Math.round(16 * mScale) },
                  ]}
                  value={searchDraft}
                  onChangeText={setSearchDraft}
                  placeholder="Search products, brands, categories"
                  placeholderTextColor="#94A3B8"
                  cursorColor="#7C3AED"
                  selectionColor="rgba(124, 58, 237, 0.25)"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  onSubmitEditing={() => submitSearchQuery(searchDraft)}
                />

                {searchDraft.length > 0 ? (
                  <TouchableOpacity accessibilityLabel="Clear search"
                    onPress={() => {
                      setSearchDraft('');
                      overlaySearchInputRef.current?.focus();
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    activeOpacity={0.7}
                    style={styles.searchOverlayClearCircle}
                  >
                    <Svg
                      width={11}
                      height={11}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={3}
                      strokeLinecap="round"
                    >
                      <Line x1="18" y1="6" x2="6" y2="18" />
                      <Line x1="6" y1="6" x2="18" y2="18" />
                    </Svg>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <ScrollView
              style={styles.searchOverlayList}
              contentContainerStyle={[
                styles.searchOverlayListContent,
                isTablet && { paddingHorizontal: 28 },
                { paddingBottom: Math.max(insets.bottom, 24) + 16 },
              ]}
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}
            >
              {searchOverlaySuggestions.length > 0 ? (
                <>
                  <Text style={styles.searchOverlaySectionLabel}>
                    {searchDraft.trim().length > 0 ? 'SUGGESTIONS' : 'TRENDING SEARCHES'}
                  </Text>
                  {searchOverlaySuggestions.map((item, idx) => {
                    const isLast = idx === searchOverlaySuggestions.length - 1;
                    return (
                      <React.Fragment key={item.key}>
                        <TouchableOpacity
                          style={styles.searchOverlayRow}
                          activeOpacity={0.62}
                          onPress={() => {
                            clearSearchFocusTimers();
                            if (item.type === 'product' && item.product) {
                              navigatingFromSearchRef.current = true;
                              Keyboard.dismiss();
                              handleProductPress(item.product);
                              closeSearchOverlayAfterNavigation();
                            } else if (item.type === 'category' && item.categoryId) {
                              navigatingFromSearchRef.current = true;
                              Keyboard.dismiss();
                              handleCategoryPress(item.categoryId);
                              closeSearchOverlayAfterNavigation();
                            } else {
                              submitSearchQuery(item.label);
                            }
                          }}
                        >
                          <View style={styles.searchOverlayThumb}>
                            {item.image ? (
                              <Image
                                source={{ uri: item.image }}
                                style={styles.searchOverlayThumbImg}
                                contentFit="cover"
                              />
                            ) : (
                              <Text style={styles.searchOverlayThumbFallback}>
                                {(item.label || 'C').charAt(0).toUpperCase()}
                              </Text>
                            )}
                          </View>
                          <View style={styles.searchOverlayTextCol}>
                            {renderHighlightedSuggestionText(
                              item.label,
                              searchDraft,
                              isTablet ? Math.round(14.5 * mScale) : 14.5
                            )}
                            {item.subtitle ? (
                              <Text style={styles.searchOverlayRowSub} numberOfLines={1}>
                                {item.subtitle}
                              </Text>
                            ) : null}
                          </View>
                          <Svg
                            width={15}
                            height={15}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#CBD5E1"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <Line x1="7" y1="17" x2="17" y2="7" />
                            <Path d="M8 7h9v9" />
                          </Svg>
                        </TouchableOpacity>
                        {!isLast ? <View style={styles.searchOverlayDivider} /> : null}
                      </React.Fragment>
                    );
                  })}
                </>
              ) : (
                <View style={styles.searchOverlayEmpty}>
                  <Text style={styles.searchOverlayEmptyText}>
                    {`No matches found for "${searchDraft.trim()}"`}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
          </Modal>
        )}

        <ScrollView
          style={styles.mainScrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && { paddingHorizontal: 28, paddingTop: 16, paddingBottom: 150, gap: 28 },
          ]}
          showsVerticalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          onScroll={handleMainScroll}
          scrollEventThrottle={32}
          onScrollEndDrag={handleScrollEndDrag}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          keyboardShouldPersistTaps="handled"
        >

          {(deferredSearch.trim().length > 0 || sortBy !== 'popularity') && (
            <View
              style={[
                styles.sectionWrap,
                deferredSearch.trim().length > 0 && {
                  minHeight: Math.max(380, appHeight - (insets.top || 24) - 240),
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, isTablet && { fontSize: Math.round(19 * mScale) }]}>
                    {deferredSearch.trim().length > 0
                      ? `${filteredProducts.length} ${filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'} FOUND`
                      : `Sorted by: ${MALL_SORT_OPTIONS.find((s) => s.id === sortBy)?.label.toLowerCase()}`}
                  </Text>
                  {sortBy !== 'popularity' && (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setSortBy('popularity')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={[styles.viewAllBtn, isTablet && { fontSize: Math.round(13.5 * mScale) }]}>Reset Filter ✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {filteredProducts.length === 0 ? (
                  <View style={styles.emptySearchContainer}>
                    <Text style={styles.emptySearchTitle}>No products found for "{deferredSearch}"</Text>
                    <Text style={styles.emptySearchSubtitle}>
                      Try searching for AERAA, Apple, Nike, Sony, Shoeswear, or Electronics
                    </Text>
                  </View>
                ) : (
                  renderProductGrid(filteredProducts.slice(0, gridLimit))
                )}
              </View>

            </View>
          )}

          {/* Keep Mall feed mounted with display:none during search so clearing (×) is instant */}
          <View style={(deferredSearch.trim().length > 0 || sortBy !== 'popularity') ? styles.hiddenMallFeed : undefined}>
              {/* ── 2 & 3. UNIFIED LAVENDER UPPER SHOWCASE (Hero Banner + Categories) ── */}
              <View
                style={[
                  styles.upperLavenderShowcase,
                  {
                    marginHorizontal: isTablet ? -28 : -16,
                    paddingHorizontal: isTablet ? 28 : 16,
                    marginTop: -16,
                    paddingTop: 4,
                    paddingBottom: isTablet ? 22 : 18,
                  },
                ]}
              >
                <LinearGradient
                  colors={['#E4D8FC', '#EDE4FD', '#F4EEFE', '#FFFFFF']}
                  locations={[0, 0.42, 0.78, 1]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={StyleSheet.absoluteFillObject}
                  pointerEvents="none"
                />

                {/* ── 2. HERO AD BANNER CAROUSEL (Isolated & Memoized) ── */}
                <MallHeroBannerCarousel
                  isActive={isActive}
                  onCategoryPress={handleCategoryPress}
                  isTablet={isTablet}
                  mScale={mScale}
                />

                {/* ── 3. CATEGORIES (4 Vertical Pill Cards - Image 1) ── */}
                <View style={{ marginTop: isTablet ? 14 : 10 }}>
                  <View style={styles.sectionWrap}>
                    <View style={styles.sectionHeaderRow}>
                      <Text style={[styles.sectionCategoryHeader, isTablet && { fontSize: Math.round(11.5 * mScale) }]}>CATEGORIES</Text>
                      <TouchableOpacity activeOpacity={0.7} onPress={() => onNavigate?.('mall-categories')}>
                        <Text style={[styles.viewAllBtn, isTablet && { fontSize: Math.round(13.5 * mScale) }]}>View All →</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.categoriesRow, isTablet && { gap: 16 }]}>
                      {CATEGORY_ITEMS.map((cat) => {
                        const thumbSize = isTablet ? Math.round(92 * mScale) : 82;
                        const thumbRadius = isTablet ? Math.round(24 * mScale) : 22;
                        const imageUri = cat.bottomImage || cat.splitLeftImage;
                        return (
                          <TouchableOpacity
                            key={cat.id}
                            style={styles.categoryPillCard}
                            activeOpacity={0.85}
                            onPress={() => handleCategoryPress(cat.id, undefined, undefined, false)}
                          >
                            {/* Clean Edge-to-Edge Category Thumbnail (no background circle) */}
                            <View
                              style={[
                                styles.categoryCircleWrap,
                                {
                                  width: thumbSize,
                                  height: thumbSize,
                                  borderRadius: thumbRadius,
                                },
                              ]}
                            >
                              <Image
                                source={cat.imageSource || { uri: imageUri }}
                                recyclingKey={String(cat.id || cat.name)}
                                style={[styles.categoryCircleImg, { borderRadius: thumbRadius }]}
                                contentFit="cover"
                                transition={0}
                                cachePolicy="memory-disk"
                              />
                            </View>

                            {/* Category Name Below */}
                            <Text
                              style={[
                                styles.categoryPillTitle,
                                isTablet && { fontSize: Math.round(13 * mScale) },
                              ]}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.85}
                            >
                              {cat.label}
                            </Text>

                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
              </View>

              {/* ── 4. FEATURED PRIVILEGES (2 cols phone, 3 cols tablet/iPad) ── */}
              <View>
                <View style={styles.sectionWrap}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionTitle, isTablet && { fontSize: Math.round(19 * mScale) }]}>Featured Privileges</Text>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                      <Text style={[styles.viewAllBtn, isTablet && { fontSize: Math.round(13.5 * mScale) }]}>View All →</Text>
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
              </View>


              {/* ── 6. TRENDING 🔥 (2 cols phone, 3 cols tablet/iPad) ── */}
              {curatedMallFeed.trendingItems.length > 0 && (
              <View>
                <View style={styles.sectionWrap}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionTitle, isTablet && { fontSize: Math.round(19 * mScale) }]}>Trending 🔥</Text>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                      <Text style={[styles.viewAllBtn, isTablet && { fontSize: Math.round(13.5 * mScale) }]}>View All →</Text>
                    </TouchableOpacity>
                  </View>

                  {renderProductGrid(curatedMallFeed.trendingItems)}
                </View>
              </View>
              )}

              {/* ── 7. TRENDY PICKS (Horizontal Carousel - Full Screen Width Bleed) ── */}
              {mountStage >= 1 && curatedMallFeed.trendyPickItems.length > 0 && (
                <View>
                  <View style={[styles.trendySectionWrap, isTablet && { marginHorizontal: -28 }]}>
                    <View style={[styles.trendyHeaderRow, isTablet && { paddingHorizontal: 28 }]}>
                      <Text style={[styles.sectionTitle, isTablet && { fontSize: Math.round(19 * mScale) }]}>Trendy Picks</Text>
                      <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                        <Text style={[styles.viewAllBtn, isTablet && { fontSize: Math.round(13.5 * mScale) }]}>Explore →</Text>
                      </TouchableOpacity>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={[styles.trendyPicksScrollContent, isTablet && { paddingHorizontal: 28, gap: 16 }]}
                    >
                      {curatedMallFeed.trendyPickItems.map((item) => (
                        <MemoizedTrendyPickCard
                          key={item.id}
                          item={item}
                          isFav={isFavorite(item.id)}
                          onPress={handleProductPress}
                          onHold={handleProductHold}
                          onToggleWishlist={toggleWishlist}
                          onShare={handleProductShare}
                          isTablet={isTablet}
                          mScale={mScale}
                        />
                      ))}
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* ── 8-12. CURATED CATEGORY GROUPS (Staged below the fold for instant open) ── */}
              {mountStage >= 1 && (
                <View onLayout={handleCuratedContainerLayout}>
                  {/* ── 8. CURATED CATEGORY 1: BEAUTY & COSMETICS ── */}
                  {curatedMallFeed.beautyEssentials.length > 0 && (
                  <CuratedCategoryGroupSection
                    sectionTitle="Earn More on Beauty"
                    brands={dynamicBeautyBrands}
                    essentialsTitle="Beauty Essentials"
                    essentials={curatedMallFeed.beautyEssentials}
                    categoryId="Cosmetic"
                    isFavorite={isFavorite}
                    onProductPress={handleProductPress}
                    onProductHold={handleProductHold}
                    onToggleWishlist={toggleWishlist}
                    onProductShare={handleProductShare}
                    onCategoryPress={handleCategoryPress}
                    onSectionLayout={handleFestLayout}
                    isTablet={isTablet}
                    mScale={mScale}
                    rewardsVersion={rewardsVersion}
                  />
                  )}

                  {mountStage >= 2 && (
                    <>
                      {/* ── 9. CURATED CATEGORY 2: FASHION ── */}
                      {curatedMallFeed.fashionEssentials.length > 0 && (
                      <CuratedCategoryGroupSection
                        sectionTitle="Earn More on Fashion"
                        brands={dynamicFashionBrands}
                        essentialsTitle="Fashion Essentials"
                        essentials={curatedMallFeed.fashionEssentials}
                        categoryId="Fashion"
                        previousSectionBg={CATEGORY_STRIPE_THEMES.beauty.productsBg}
                        isFavorite={isFavorite}
                        onProductPress={handleProductPress}
                        onProductHold={handleProductHold}
                        onToggleWishlist={toggleWishlist}
                        onProductShare={handleProductShare}
                        onCategoryPress={handleCategoryPress}
                        onSectionLayout={handleFestLayout}
                        isTablet={isTablet}
                        mScale={mScale}
                        rewardsVersion={rewardsVersion}
                      />
                      )}

                      {/* ── 10. CURATED CATEGORY 3: BAGS & ACCESSORIES ── */}
                      {curatedMallFeed.bagEssentials.length > 0 && (
                      <CuratedCategoryGroupSection
                        sectionTitle="Earn More on Bags"
                        brands={dynamicBagBrands}
                        essentialsTitle="Bag Essentials"
                        essentials={curatedMallFeed.bagEssentials}
                        categoryId="Bags"
                        previousSectionBg={CATEGORY_STRIPE_THEMES.fashion.productsBg}
                        isFavorite={isFavorite}
                        onProductPress={handleProductPress}
                        onProductHold={handleProductHold}
                        onToggleWishlist={toggleWishlist}
                        onProductShare={handleProductShare}
                        onCategoryPress={handleCategoryPress}
                        onSectionLayout={handleFestLayout}
                        isTablet={isTablet}
                        mScale={mScale}
                        rewardsVersion={rewardsVersion}
                      />
                      )}
                    </>
                  )}

                  {mountStage >= 3 && (
                    <>
                      {/* ── 11. CURATED CATEGORY 4: SHOESWEAR & SNEAKERS ── */}
                      {curatedMallFeed.shoesEssentials.length > 0 && (
                      <CuratedCategoryGroupSection
                        sectionTitle="Earn More on Shoeswear"
                        brands={dynamicShoesBrands}
                        essentialsTitle="Shoeswear Essentials"
                        essentials={curatedMallFeed.shoesEssentials}
                        categoryId="Shoeswear"
                        previousSectionBg={CATEGORY_STRIPE_THEMES.bags.productsBg}
                        isFavorite={isFavorite}
                        onProductPress={handleProductPress}
                        onProductHold={handleProductHold}
                        onToggleWishlist={toggleWishlist}
                        onProductShare={handleProductShare}
                        onCategoryPress={handleCategoryPress}
                        onSectionLayout={handleFestLayout}
                        isTablet={isTablet}
                        mScale={mScale}
                        rewardsVersion={rewardsVersion}
                      />
                      )}

                      {/* ── 12. CURATED CATEGORY 5: PERFUMES & FRAGRANCES ── */}
                      {curatedMallFeed.perfumeEssentials.length > 0 && (
                      <CuratedCategoryGroupSection
                        sectionTitle="Earn More on Perfumes"
                        brands={dynamicPerfumeBrands}
                        essentialsTitle="Perfume Essentials"
                        essentials={curatedMallFeed.perfumeEssentials}
                        categoryId="Cosmetic"
                        previousSectionBg={CATEGORY_STRIPE_THEMES.shoeswear.productsBg}
                        isFavorite={isFavorite}
                        onProductPress={handleProductPress}
                        onProductHold={handleProductHold}
                        onToggleWishlist={toggleWishlist}
                        onProductShare={handleProductShare}
                        onCategoryPress={handleCategoryPress}
                        onSectionLayout={handleFestLayout}
                        isTablet={isTablet}
                        mScale={mScale}
                        rewardsVersion={rewardsVersion}
                      />
                      )}
                    </>
                  )}

                  {mountStage >= 4 && (
                    <>
                      {/* ── 13+. DYNAMIC SELLER-ADDED CATEGORIES (Created automatically below Perfumes) ── */}
                      {curatedMallFeed.dedupedDynamicGroups.map((group, gIdx) => {
                        const prevBg = gIdx === 0
                          ? CATEGORY_STRIPE_THEMES.perfumes.productsBg
                          : curatedMallFeed.dedupedDynamicGroups[gIdx - 1].theme.productsBg;

                        return (
                          <CuratedCategoryGroupSection
                            key={`dynamic-group-${group.categoryId}`}
                            sectionTitle={group.sectionTitle}
                            brands={group.brands}
                            essentialsTitle={group.essentialsTitle}
                            essentials={group.essentials}
                            categoryId={group.categoryId}
                            previousSectionBg={prevBg}
                            isFavorite={isFavorite}
                            onProductPress={handleProductPress}
                            onProductHold={handleProductHold}
                            onToggleWishlist={toggleWishlist}
                            onProductShare={handleProductShare}
                            onCategoryPress={handleCategoryPress}
                            onSectionLayout={handleFestLayout}
                            customTheme={group.theme}
                            customThemeKey={group.themeKey}
                            isTablet={isTablet}
                            mScale={mScale}
                            rewardsVersion={rewardsVersion}
                          />
                        );
                      })}
                    </>
                  )}
                </View>
              )}
          </View>

          {/* Footer shown at the very end of the Mall (feed and search results) */}
                            <View style={styles.searchBharatFooter}>
                <Text style={styles.searchBharatFooterText}>
                  Built in Karnavati, for Bharat
                </Text>
                <View style={styles.indiaFlagWrap}>
                  <Svg width={18} height={12} viewBox="0 0 24 16">
                    <Rect width="24" height="5.33" y="0" fill="#FF9933" />
                    <Rect width="24" height="5.33" y="5.33" fill="#FFFFFF" />
                    <Rect width="24" height="5.33" y="10.67" fill="#138808" />
                    <Circle cx="12" cy="8" r="2.2" stroke="#000088" strokeWidth="0.6" fill="none" />
                    <Circle cx="12" cy="8" r="0.6" fill="#000088" />
                    <Circle cx="12" cy="8" r="1.6" stroke="#000088" strokeWidth="0.3" strokeDasharray="0.4,0.4" fill="none" />
                  </Svg>
                </View>
              </View>
          {/* Generous bottom spacing for floating bottom navigation bar */}
          <View style={{ height: 130 }} />
        </ScrollView>
      </View>

      {/* ── 13. SORT & FILTER DROPDOWN POPOVER (Matching User Reference Image) ── */}
      {isSortDropdownVisible && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 999 }]} pointerEvents="box-none">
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
        </View>
      )}

      {/* ── 14. HOLD / LONG-PRESS POP-UP PREVIEW & DIRECT SHARE MODAL (mounted lazily) ── */}
      {isPreviewVisible && previewProduct && (
        <ProductHoldPreviewModal
          visible={isPreviewVisible}
          product={previewProduct}
          originLayout={originLayout}
          onClose={handleClosePreview}
          isFav={isFavorite(previewProduct.id)}
          onToggleWishlist={() => toggleWishlist(previewProduct.id)}
          onPressProduct={handleProductPress}
        />
      )}

      {!!shareProduct && (
        <MallShareModal
          visible
          product={shareProduct}
          onClose={() => setShareProduct(null)}
        />
      )}
    </View>
  );
}

const MallScreen = React.memo(MallScreenInner);
export default MallScreen;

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
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    zIndex: 30,
  },
  upperLavenderShowcase: {
    overflow: 'hidden',
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  festiveHeroOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  festiveHeroLeft: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
    zIndex: 2,
  },
  festiveEyebrow: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#5E5278',
    letterSpacing: -0.1,
    marginBottom: 4,
  },
  festiveHeadline: {
    fontSize: 21,
    fontWeight: '800',
    color: '#240A4C',
    lineHeight: 25,
    letterSpacing: -0.5,
  },
  sponsorLogoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
    backgroundColor: 'transparent',
  },
  sponsorLogoName: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#240A4C',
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
    fontSize: 25,
    fontWeight: '800',
    color: '#240A4C',
    letterSpacing: -0.5,
  },
  headerSubTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#5E5278',
    marginTop: 1,
  },
  headerIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'transparent',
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
    height: 46,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.85)',
    shadowColor: '#240A4C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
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
  hiddenMallFeed: {
    display: 'none',
  },
  searchOverlayRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchOverlayHeader: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
  },
  searchOverlayBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: '#F7F6FB',
    borderRadius: 15,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#EAE6F7',
  },
  searchOverlayBackBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  searchOverlayInput: {
    flex: 1,
    height: '100%',
    fontSize: 14.5,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500',
    letterSpacing: -0.15,
    color: '#0F172A',
    backgroundColor: 'transparent',
    paddingVertical: 0,
    ...(Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)),
  },
  searchOverlayClearCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#B8C0CC',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    marginRight: 2,
  },
  searchOverlayList: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchOverlayListContent: {
    paddingHorizontal: 18,
    paddingTop: 2,
  },
  searchOverlaySectionLabel: {
    fontSize: 10.5,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    letterSpacing: 1.0,
    color: '#94A3B8',
    marginBottom: 8,
    marginTop: 2,
  },
  searchOverlayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  searchOverlayDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#F1F5F9',
    marginLeft: 60,
  },
  searchOverlayThumb: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  searchOverlayThumbImg: {
    width: 46,
    height: 46,
  },
  searchOverlayThumbFallback: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: '#64748B',
  },
  searchOverlayTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  searchOverlayRowTextMedium: {
    fontSize: 14.5,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500',
    letterSpacing: -0.2,
    color: '#0F172A',
  },
  searchOverlayRowTextSemi: {
    fontSize: 14.5,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    letterSpacing: -0.15,
    color: '#0F172A',
  },
  searchOverlayRowTextMatch: {
    fontFamily: 'Inter_400Regular',
    fontWeight: '400',
    color: '#64748B',
  },
  searchOverlayRowSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    fontWeight: '400',
    letterSpacing: -0.05,
    color: '#94A3B8',
  },
  searchOverlayEmpty: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  searchOverlayEmptyText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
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
  searchBharatFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 32,
    paddingBottom: 6,
    transform: [{ translateY: 45 }],
    width: '100%',
  },
  searchBharatFooterText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#9CA3AF',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  indiaFlagWrap: {
    width: 18,
    height: 12,
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(0, 0, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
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
    marginTop: 6,
  },
  categoryPillCard: {
    flex: 1,
    alignItems: 'center',
  },
  categoryCircleWrap: {
    backgroundColor: '#F5F5F7',
    overflow: 'hidden',
    shadowColor: '#240A4C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryCircleImg: {
    width: '100%',
    height: '100%',
  },
  categoryPillTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#240A4C',
    letterSpacing: -0.2,
    textAlign: 'center',
    marginTop: 8,
  },
  categoryPillDiscount: {
    marginTop: 2,
    fontSize: 9.5,
    fontWeight: '600',
    color: '#6D28D9',
    letterSpacing: 0.1,
    textAlign: 'center',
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
    borderWidth: 0,
    borderColor: 'transparent',
  },
  cardImageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
    marginTop: -1,
    paddingHorizontal: 13,
    paddingTop: 12,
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
    backgroundColor: 'transparent',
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
    borderWidth: 0,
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

  /* ── FEST PROMO BANNER STYLES (Screenshot 1 Layout) ── */
  festBannerOuterWrap: {
    width: '100%',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  festBannerCard: {
    width: '100%',
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  festUpperDeck: {
    width: '100%',
    minHeight: 96,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  festCloudTrackContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  festCloudMovingTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 720,
    height: '100%',
  },
  festCloudSingleTrack: {
    position: 'absolute',
    top: 0,
    width: 360,
    height: '100%',
  },
  festCloudItem: {
    position: 'absolute',
  },
  festMotionCenterContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 16,
  },
  festMotionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  festSparkle: {
    fontSize: 16,
    fontWeight: '800',
    marginRight: 4,
  },
  festMainTitle: {
    fontSize: 27,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.6,
  },
  festWord: {
    fontSize: 23,
    fontWeight: '700',
    marginLeft: 4,
    marginRight: 4,
  },
  festSparkleSmall: {
    fontSize: 13,
    fontWeight: '800',
  },
  festMotionSubtitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  festPoweredByRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  festPoweredByLabel: {
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0.3,
  },
  festPoweredByBrandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  festPoweredByBrandLogo: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  festPoweredByBrandName: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  festContentRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'stretch',
  },
  festHeroCard: {
    width: 120,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingTop: 10,
    paddingHorizontal: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  festHeroTopDealsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  festHeroDiamond: {
    fontSize: 9,
    fontWeight: '800',
  },
  festHeroTopText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  festHeroDealsWord: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.6,
    marginTop: -2,
    marginBottom: 4,
  },
  festHeroDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
    marginTop: 2,
    marginBottom: 2,
  },
  festHeroDot: {
    height: 3.5,
    borderRadius: 2,
  },
  festHeroDotActive: {
    width: 12,
  },
  festHeroDotInactive: {
    width: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  festHeroSliderWrap: {
    flex: 1,
    width: 120,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  festHeroScrollView: {
    width: 120,
    height: '100%',
  },
  festHeroSlideItem: {
    width: 120,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingBottom: 22,
  },
  festHeroImgWrap: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingBottom: 22,
    overflow: 'hidden',
  },
  festHeroImg: {
    width: '100%',
    height: '100%',
  },
  festHeroPriceBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderTopLeftRadius: 13,
    borderBottomRightRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 54,
  },
  festHeroPriceStrikethrough: {
    fontSize: 9,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.75)',
    textDecorationLine: 'line-through',
    lineHeight: 11,
  },
  festHeroPriceNow: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 16,
  },
  festGridContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  festTileCard: {
    width: '48%',
    height: 114,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  festTileTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    paddingHorizontal: 4,
    lineHeight: 13,
  },
  festTileImgWrap: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  festTileImg: {
    width: '100%',
    height: '100%',
  },
  festTileStrip: {
    width: '100%',
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  festTileStripText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.3,
    textAlign: 'center',
    paddingHorizontal: 2,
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
    bottom: -1,
    alignSelf: 'center',
    width: 132,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  discountBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4.5,
    paddingTop: 2,
  },
  discountBadgeText: {
    color: '#1E293B',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: -0.1,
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
