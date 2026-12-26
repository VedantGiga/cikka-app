import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import Reanimated, {
  Easing as ReanimatedEasing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest, getActiveBaseUrl } from '../api/client';
import { CI_POINTS_PER_RUPEE, rupeesToCiPoints } from '../constants/rewards';
import { useAuth } from '../context/AuthContext';
import { useNavScrollHandlers } from '../context/NavVisibilityContext';
import { useNotifications } from '../context/NotificationContext';
import { useWallet } from '../context/WalletContext';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';
import { CikkaIcon } from './CikkaComponents';
import CikkaBlurBackdrop from './common/CikkaBlurBackdrop';
import { getFloatingNavMetrics } from './home/FloatingBottomNav';
import BrandVoucherShareModal from './rewards/BrandVoucherShareModal';
import { setCachedHubbleBrands } from '../utils/hubbleCatalogCache';
import { smartSearchCoupons } from '../utils/smartCouponSearch';

import { runTryAsync } from '@/utils/tryFlow';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { hitSlopFor } from '@/constants/touch';
if (Platform.OS === 'android' && !(global as any).nativeFabricUIManager && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const MAX_GIFT_CARD_VALUE = 25000;
const MIN_GIFT_CARD_VALUE = 50;
const PRESET_AMOUNTS = [100, 200, 1000, 2000];

type BrandAmountRules = {
  /** Only these exact amounts are accepted (Hubble FIXED denomination brands). */
  fixed: number[] | null;
  min: number;
  max: number;
  presets: number[];
};

/** Per-brand amount rules from Hubble's amountRestrictions (falls back to app defaults). */
const getBrandAmountRules = (brand?: {
  denominationType?: string;
  amountRestrictions?: {
    minVoucherAmount?: number;
    maxVoucherAmount?: number;
    minOrderAmount?: number;
    maxOrderAmount?: number;
    denominations?: number[] | null;
  };
} | null): BrandAmountRules => {
  const r = brand?.amountRestrictions || {};
  const list = Array.isArray(r.denominations)
    ? Array.from(new Set(r.denominations.map(Number).filter((n) => Number.isFinite(n) && n > 0))).sort((a, b) => a - b)
    : [];
  const isFixed = String(brand?.denominationType || '').toUpperCase() === 'FIXED' && list.length > 0;
  if (isFixed) {
    return { fixed: list, min: list[0], max: list[list.length - 1], presets: list.slice(0, 6) };
  }
  const min = Math.max(MIN_GIFT_CARD_VALUE, Number(r.minVoucherAmount || r.minOrderAmount) || MIN_GIFT_CARD_VALUE);
  const max = Math.max(min, Math.min(MAX_GIFT_CARD_VALUE, Number(r.maxVoucherAmount || r.maxOrderAmount) || MAX_GIFT_CARD_VALUE));
  let presets = PRESET_AMOUNTS.filter((a) => a >= min && a <= max);
  if (presets.length === 0) presets = Array.from(new Set([min, max]));
  return { fixed: null, min, max, presets };
};

/** Snap an amount to what the brand accepts (nearest allowed fixed value, or clamp to range). */
const snapToBrandAmount = (value: number, rules: BrandAmountRules): number => {
  if (rules.fixed) {
    return rules.fixed.reduce((best, d) => (Math.abs(d - value) < Math.abs(best - value) ? d : best), rules.fixed[0]);
  }
  return Math.min(rules.max, Math.max(rules.min, value));
};

const FLOAT_BURGER_IMG = require('../../assets/images/rewards-float-burger.png');
const FLOAT_AIRPLANE_IMG = require('../../assets/images/rewards-float-airplane.png');
const FLOAT_TRAVEL_BAG_IMG = require('../../assets/images/rewards-float-travel-bag.png');
const FLOAT_CONTROLLER_IMG = require('../../assets/images/rewards-float-gaming-controller.png');
const TICKET_BARCODE_IMG = require('../../assets/images/reward-ticket-barcode.png');

export interface HubbleCouponsSectionProps {
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  searchQuery?: string;
  onOrderSuccess?: (orderData: any) => void;
  onNavigate?: (screen: string, data?: any) => void;
  isActive?: boolean;
  onSearchOpenChange?: (open: boolean) => void;
  initialBrandId?: string;
  /** Full brand object passed from another screen (e.g. All Coupons → Popular brands). */
  initialBrand?: BrandItem;
  /** Changes on every open request so the same brand can be opened again. */
  initialBrandNonce?: string | number;
  headlessDetailOnly?: boolean;
  onDetailClose?: () => void;
}

export interface BrandItem {
  id: string;
  title: string;
  brandDescription?: string;
  category: string;
  subCategory?: string;
  categories?: string[];
  tags?: string[];
  cardType?: string;
  redemptionType?: string;
  voucherExpiryInMonths?: number;
  logoUrl?: string;
  iconImageUrl?: string;
  thumbnailUrl?: string;
  defaultDenomination?: number;
  /** Hubble: FIXED = only the listed denominations; FLEXIBLE = any amount in range. */
  denominationType?: string;
  amountRestrictions?: {
    minOrderAmount?: number;
    maxOrderAmount?: number;
    minVoucherAmount?: number;
    maxVoucherAmount?: number;
    maxVouchersPerOrder?: number;
    denominations?: number[] | null;
  };
  discountPercentage?: number;
  termsAndConditions?: string[];
  howToUseInstructions?: any;
  usageInstructions?: any;
  tncDetailed?: any;
}

const CATEGORIES = [
  'All Categories',
  'Dining',
  'Travel',
  'Grocery',
  'Gaming',
  'Fashion',
  'One Stop',
  'Beverages',
  'Hot Deals',
];

const CATEGORY_SHOWCASE_ITEMS = [
  {
    key: 'Dining',
    label: 'dining',
    bgColor: '#4A0404',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 18,
  },
  {
    key: 'Travel',
    label: 'travel',
    bgColor: '#0F294A',
    image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 14,
  },
  {
    key: 'Grocery',
    label: 'grocery',
    bgColor: '#0B3B2B',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 12,
  },
  {
    key: 'Gaming',
    label: 'gaming',
    bgColor: '#1E1B4B',
    image: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 10,
  },
  {
    key: 'Fashion',
    label: 'fashion',
    bgColor: '#3B0D2C',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 24,
  },
  {
    key: 'One Stop',
    label: 'shopping',
    bgColor: '#1E293B',
    image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 16,
  },
  {
    key: 'Beverages',
    label: 'beverages',
    bgColor: '#3E2723',
    image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 11,
  },
  {
    key: 'Hot Deals',
    label: 'hot deals',
    bgColor: '#451A03',
    image: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?w=700&auto=format&fit=crop&q=80',
    fallbackCount: 28,
  },
];

const SMART_SEARCH_CATEGORIES = [
  'Fashion...',
  'Travel...',
  'Beauty...',
  'OTT...',
  'Watches...',
  'Grocery...',
  'Electronics...',
  'Dining...',
  'Gaming...',
  'Jewellery...',
  'Beverages...',
  'Flights...',
];

const DEFAULT_CATALOG_IDEAS = [
  { label: 'Dining & Food', query: 'Food' },
  { label: 'Groceries', query: 'Grocery' },
  { label: 'Fashion & Apparel', query: 'Fashion' },
  { label: 'Electronics', query: 'Electronics' },
  { label: 'Gold Jewellery', query: 'Jewellery' },
  { label: 'Movies & Cinema', query: 'Entertainment' },
  { label: 'Cafes & Coffee', query: 'Coffee' },
  { label: 'Travel & Stays', query: 'Travel' },
  { label: 'Home & Living', query: 'Furnishing' },
  { label: 'Gaming', query: 'Gaming' },
];

const DEFAULT_POPULAR_BRANDS = [
  { match: 'swiggy', title: 'Swiggy', query: 'Swiggy', saveText: 'SAVE 5%', bg: '#EA580C' },
  { match: 'zomato', title: 'Zomato', query: 'Zomato', saveText: 'SAVE 5%', bg: '#E11D48' },
  { match: 'zepto', title: 'Zepto', query: 'Zepto', saveText: 'SAVE 1%', bg: '#8B5CF6' },
  { match: 'myntra', title: 'Myntra', query: 'Myntra', saveText: 'SAVE 5%', bg: '#EC4899' },
  { match: 'ikea', title: 'IKEA', query: 'IKEA', saveText: 'SAVE 5%', bg: '#2563EB' },
  { match: 'reliance digital', title: 'Reliance Di...', query: 'Reliance Digital', saveText: 'SAVE 3%', bg: '#DC2626' },
  { match: 'starbucks', title: 'Starbucks', query: 'Starbucks', saveText: 'SAVE 5%', bg: '#059669' },
  { match: 'kalyan jewellers', title: 'Kalyan', query: 'Kalyan', saveText: 'SAVE 2%', bg: '#D97706' },
];

// Priority big-brand ordering for the Cikka Rewards circular wheel so top everyday brands
// appear immediately at center, right, AND left wrap-around positions on open.
const WHEEL_PRIORITY_KEYWORDS: string[] = [
  'zepto',
  'swiggy',
  'uber',
  'rapido',
  'zomato',
  'amazon',
  'flipkart',
  'blinkit',
  'myntra',
  'bigbasket',
  'ola',
  'bookmyshow',
  'domino',
  'starbucks',
  'makemytrip',
  'nykaa',
  'ajio',
  'kfc',
  'mcdonald',
  'apple',
  'croma',
  'google play',
  'pvr',
  'nike',
  'ikea',
  'jio mart',
  'jiomart',
  'reliance digital',
  'playstation',
  'steam',
];

function getWheelPriorityRank(title: string): number {
  const t = (title || '').toLowerCase();
  const idx = WHEEL_PRIORITY_KEYWORDS.findIndex((kw) => t.includes(kw));
  return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
}

function orderBrandsForCircularWheel(items: BrandItem[]): BrandItem[] {
  if (items.length <= 2) return items;
  const prioritized = items
    .map((item, origIdx) => ({ item, origIdx, rank: getWheelPriorityRank(item.title) }))
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.origIdx - b.origIdx));

  const top = prioritized.filter((x) => x.rank < Number.MAX_SAFE_INTEGER).map((x) => x.item);
  const rest = prioritized.filter((x) => x.rank === Number.MAX_SAFE_INTEGER).map((x) => x.item);

  // Place top everyday brands symmetrically around index 0 (Zepto center, Swiggy/Amazon right, Uber/Rapido/Zomato left)
  if (top.length < 4) return [...top, ...rest];
  const center = top.slice(0, 1); // Zepto (or highest available)
  const rightSide: BrandItem[] = [];
  const leftSideReversed: BrandItem[] = [];
  top.slice(1).forEach((brand, i) => {
    // Even indices go right (+1, +2, ...); odd indices go left (-1, -2, ...)
    if (i % 2 === 0) {
      rightSide.push(brand);
    } else {
      leftSideReversed.push(brand);
    }
  });
  // Reverse leftSide so index n-1 is the #2/#3 brand (e.g. Uber), n-2 is Rapido/Zomato, etc.
  return [...center, ...rightSide, ...rest, ...leftSideReversed.reverse()];
}

const TOP_BRAND_CONFIGS = [
  {
    match: 'ikea',
    title: 'IKEA',
    saveText: 'SAVE 5%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/ikea/square-thumbnail/active.webp',
  },
  {
    match: 'reliance digital',
    title: 'Reliance Di...',
    saveText: 'SAVE 3%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/reliance-digital/square-thumbnail/active.webp',
  },
  {
    match: 'jio mart',
    title: 'Jio Mart',
    saveText: 'SAVE 2%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/jio-mart/square-thumbnail/active.webp',
  },
  {
    match: 'indriya',
    title: 'Indriya',
    saveText: 'SAVE 1%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/indriya/square-thumbnail/active.webp',
  },
  {
    match: 'zepto',
    title: 'Zepto',
    saveText: 'SAVE 1%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/zepto/square-thumbnail/active.webp',
  },
  {
    match: 'district pass',
    title: 'District P...',
    saveText: 'SAVE 7.5%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/district_pass/square-thumbnail/active.webp',
  },
  {
    match: 'flipkart',
    title: 'Flipkart',
    saveText: 'SAVE 1%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/flipkart/square-thumbnail/active.webp',
  },
  {
    match: 'amazon',
    title: 'Amazon sh...',
    saveText: 'SAVE 5%',
    fallbackThumbnail: 'https://cdn.myhubble.money/voucher-products/amazon/square-thumbnail/active.webp',
  },
];

const resolveApiImageUrl = (url?: string): string | null => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  let fullUrl = trimmed;
  if (trimmed.startsWith('/')) {
    const active = getActiveBaseUrl();
    const baseOrigin = active ? active.replace(/\/api\/?$/, '') : 'https://api.cikka.club';
    fullUrl = `${baseOrigin}${trimmed}`;
  }

  try {
    return encodeURI(decodeURI(fullUrl));
  } catch (_) {
    return fullUrl;
  }
};

const getBrandRedeemInstructions = (brand: BrandItem | null): string[] => {
  if (!brand) return [];

  // 1. Try howToUseInstructions
  if (brand.howToUseInstructions) {
    if (Array.isArray(brand.howToUseInstructions)) {
      const instructions: string[] = [];
      for (const item of brand.howToUseInstructions) {
        if (typeof item === 'string' && item.trim()) {
          instructions.push(item.trim());
        } else if (item && typeof item === 'object' && Array.isArray(item.instructions)) {
          for (const sub of item.instructions) {
            if (typeof sub === 'string' && sub.trim()) {
              instructions.push(sub.trim());
            }
          }
        }
      }
      if (instructions.length > 0) return instructions;
    }
  }

  // 2. Try usageInstructions
  if (brand.usageInstructions && typeof brand.usageInstructions === 'object') {
    const combined: string[] = [];
    if (Array.isArray(brand.usageInstructions.ONLINE)) {
      combined.push(...brand.usageInstructions.ONLINE);
    }
    if (Array.isArray(brand.usageInstructions.OFFLINE)) {
      combined.push(...brand.usageInstructions.OFFLINE);
    }
    if (combined.length > 0) {
      return combined.filter((s) => typeof s === 'string' && s.trim());
    }
  }

  // 3. Dynamic fallback based on brand title
  const brandName = brand.title || 'the brand';
  return [
    `Open the ${brandName} app and click on "Profile"`,
    `In the money or wallet section, click on "Claim gift card" or "Add Gift Card"`,
    `Enter the 16 digit card number and 6 digit pin and tap on claim`,
    `The amount of the gift card can now be used at checkout`,
  ];
};

const getBrandTerms = (brand: BrandItem | null): string[] => {
  if (!brand) return [];

  // 1. Try termsAndConditions string array
  if (Array.isArray(brand.termsAndConditions) && brand.termsAndConditions.length > 0) {
    const list = brand.termsAndConditions
      .map((t) => (typeof t === 'string' ? t.replace(/^[\s•*-]+/, '').trim() : ''))
      .filter(Boolean);
    if (list.length > 0) return list;
  }

  // 2. Try tncDetailed
  if (brand.tncDetailed?.sections && Array.isArray(brand.tncDetailed.sections)) {
    const list: string[] = [];
    for (const section of brand.tncDetailed.sections) {
      if (Array.isArray(section.items)) {
        for (const item of section.items) {
          if (item?.text && typeof item.text === 'string') {
            list.push(item.text.replace(/^[\s•*-]+/, '').trim());
          }
        }
      }
    }
    if (list.length > 0) return list;
  }

  // 3. Fallback terms based on brand details
  const expiryTerm =
    brand.voucherExpiryInMonths && brand.voucherExpiryInMonths > 0
      ? `Valid for ${brand.voucherExpiryInMonths} ${brand.voucherExpiryInMonths === 1 ? 'month' : 'months'} from the date of issuance.`
      : `No expiry date: Reward Store coupons never expire and stay valid until redeemed.`;
  return [
    expiryTerm,
    `Can be redeemed multiple times until the balance is exhausted.`,
    `Non-refundable and cannot be exchanged for cash.`,
    `In case order amount exceeds voucher balance, the remaining amount can be paid via UPI, Net Banking or Card.`,
  ];
};

const formatBrandValidity = (months?: number): string => {
  if (!months || months <= 0) return 'Never Expires';
  return `${months} ${months === 1 ? 'Month' : 'Months'}`;
};

const formatVoucherValidTill = (raw: unknown): string => {
  if (!raw) return 'Never Expires';
  const s = String(raw).trim();
  if (!s || /never|no\s*expiry|na$|n\/a/i.test(s)) return 'Never Expires';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const INITIAL_FEATURED_BRANDS: BrandItem[] = [];

interface CircularGalleryItem {
  id?: string;
  image: string;
  text?: string;
  subtitle?: string;
  badgeText?: string;
  cardMode?: 'category' | 'brand';
  bgColor?: string;
  catKey?: string;
  description?: string;
  alt?: string;
}

interface CircularGalleryProps {
  items?: CircularGalleryItem[];
  bend?: number;
  textColor?: string;
  borderRadius?: number;
  scrollSpeed?: number;
  scrollEase?: number;
  itemSize?: number;
  itemAspect?: number;
  gap?: number;
  containerHeight?: number;
  showTitles?: boolean;
  snap?: boolean;
  openOnClick?: boolean;
  resetKey?: string;
  jumpRequest?: { index: number; seq: number; spin?: boolean } | null;
  externalScrollDelta?: number;
  isActive?: boolean;
  onItemClick?: (item: CircularGalleryItem, index: number) => void;
  onActiveChange?: (index: number) => void;
}

const CG_WORLD_HEIGHT = 16.57;
const GLASS_GRADIENT_COLORS: [string, string, string] =
  Platform.OS === 'web'
    ? [
      'rgba(255, 255, 255, 0.42)',
      'rgba(218, 240, 255, 0.24)',
      'rgba(130, 198, 255, 0.28)',
    ]
    : [
      'rgba(182, 222, 255, 0.98)',
      'rgba(128, 196, 252, 0.98)',
      'rgba(92, 178, 250, 0.99)',
    ];
const GLASS_GRADIENT_LOCATIONS: [number, number, number] = [0, 0.55, 1];
const GLASS_START = { x: 0.5, y: 0 };
const GLASS_END = { x: 0.5, y: 1 };
const cgWrap = (value: number, length: number) => ((value % length) + length) % length;

interface CircularGalleryCardProps {
  slot: number;
  index: number;
  item: CircularGalleryItem;
  scrollSV: SharedValue<number>;
  spacing: number;
  screenWidth: number;
  containerHeight: number;
  bend: number;
  frameW: number;
  frameH: number;
  h: number;
  pad: number;
  footerH: number;
  outerRadius: number;
  innerRadius: number;
  showTitles: boolean;
  textColor: string;
  onPress: (item: CircularGalleryItem, index: number) => void;
}

const CircularGalleryCard = React.memo<CircularGalleryCardProps>(({
  slot,
  index,
  item,
  scrollSV,
  spacing,
  screenWidth,
  containerHeight,
  bend,
  frameW,
  frameH,
  h,
  pad,
  footerH,
  outerRadius,
  innerRadius,
  showTitles,
  textColor,
  onPress,
}) => {
  const arcDepth = useMemo(
    () => (Math.abs(bend) * Math.max(containerHeight, 360)) / CG_WORLD_HEIGHT,
    [bend, containerHeight]
  );
  const arcHalf = useMemo(
    () => Math.max(screenWidth, containerHeight * 1.95) / 2,
    [screenWidth, containerHeight]
  );
  const arcRadius = useMemo(
    () => (arcDepth > 0 ? (arcHalf * arcHalf + arcDepth * arcDepth) / (2 * arcDepth) : 1),
    [arcHalf, arcDepth]
  );

  const animatedSlotStyle = useAnimatedStyle(() => {
    const x = slot * spacing - scrollSV.value;
    let arcY = 0;
    let arcAngle = 0;
    if (bend !== 0 && arcDepth > 0) {
      const reach = Math.min(Math.abs(x), arcHalf, arcRadius * 0.999);
      const arc = arcRadius - Math.sqrt(Math.max(0, arcRadius * arcRadius - reach * reach));
      const signX = x > 0 ? 1 : x < 0 ? -1 : 0;
      const angle = signX * Math.asin(reach / arcRadius);
      arcY = bend > 0 ? -arc : arc;
      arcAngle = bend > 0 ? -angle : angle;
    }
    const angleDeg = (-arcAngle * 180) / Math.PI;
    const distNorm = Math.min(1.25, Math.abs(x) / Math.max(1, spacing));
    const cardScale = 1 - Math.min(0.11, distNorm * 0.085);
    const signX = x > 0 ? 1 : x < 0 ? -1 : 0;
    const yawDeg = -signX * Math.min(14, distNorm * 10);
    const slotZIndex = Math.round(60 - distNorm * 35);

    return {
      zIndex: slotZIndex,
      transform: [
        { perspective: 950 },
        { translateX: x },
        { translateY: -arcY },
        { rotate: `${angleDeg}deg` },
        { rotateY: `${yawDeg}deg` },
        { scale: cardScale },
      ],
    };
  }, [slot, spacing, bend, arcDepth, arcHalf, arcRadius]);

  const initials = (item.text || 'CI')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 2)
    .toUpperCase();
  const isCategoryCard = item.cardMode === 'category';

  return (
    <Reanimated.View
      style={[
        cgStyles.cardSlot,
        {
          width: frameW,
          left: screenWidth / 2 - frameW / 2,
          top: Math.max(4, containerHeight / 2 - frameH / 2 - 14),
        },
        animatedSlotStyle,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onPress(item, index)}
        style={[
          cgStyles.glassFrameShadow,
          {
            width: frameW,
            height: frameH,
            borderRadius: outerRadius,
          },
        ]}
      >
        <LinearGradient
          colors={GLASS_GRADIENT_COLORS}
          locations={GLASS_GRADIENT_LOCATIONS}
          start={GLASS_START}
          end={GLASS_END}
          style={[
            cgStyles.glassFrame,
            {
              paddingTop: pad,
              paddingHorizontal: pad,
              borderRadius: outerRadius,
            },
          ]}
        >
          {isCategoryCard ? (
            <View
              style={[
                cgStyles.cardBox,
                {
                  height: h,
                  borderRadius: innerRadius,
                  backgroundColor: item.bgColor || '#4A0404',
                },
              ]}
            >
              {item.image ? (
                <ExpoImage
                  source={{ uri: item.image }}
                  recyclingKey={String(item.id || index)}
                  style={StyleSheet.absoluteFillObject}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={0}
                />
              ) : (
                <View style={cgStyles.fallbackBox}>
                  <Text style={cgStyles.fallbackText}>{initials}</Text>
                </View>
              )}
              <LinearGradient
                colors={[
                  item.bgColor || '#4A0404',
                  `${item.bgColor || '#4A0404'}E6`,
                  'transparent',
                ]}
                locations={[0, 0.28, 0.58]}
                style={cgStyles.categoryTopScrim}
                pointerEvents="none"
              />
              <View style={cgStyles.categoryCardHeaderOverlay} pointerEvents="none">
                <Text style={cgStyles.categoryCardTitle} numberOfLines={1}>
                  {item.text || ''}
                </Text>
              </View>
            </View>
          ) : (
            <View
              style={[
                cgStyles.cardBox,
                {
                  height: h,
                  borderRadius: innerRadius,
                  backgroundColor:
                    Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.14)' : '#8E9BAA',
                },
              ]}
            >
              {item.image ? (
                <>
                  <ExpoImage
                    source={{ uri: item.image }}
                    recyclingKey={`${item.id || index}-bg`}
                    style={[
                      StyleSheet.absoluteFillObject,
                      { transform: [{ scale: 1.35 }] },
                    ]}
                    contentFit="cover"
                    blurRadius={Platform.OS === 'android' ? 14 : 35}
                    cachePolicy="memory-disk"
                    transition={0}
                  />
                  <ExpoImage
                    source={{ uri: item.image }}
                    recyclingKey={`${item.id || index}-fg`}
                    style={StyleSheet.absoluteFillObject}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    transition={0}
                  />
                </>
              ) : (
                <View style={cgStyles.fallbackBox}>
                  <Text style={cgStyles.fallbackText}>{initials}</Text>
                </View>
              )}
            </View>
          )}

          {showTitles && (
            <View style={[cgStyles.glassFooter, { height: footerH }]}>
              <Text
                style={[cgStyles.titleText, { color: textColor }]}
                numberOfLines={1}
              >
                {isCategoryCard ? (item.subtitle || item.text || '') : (item.text || '')}
              </Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Reanimated.View>
  );
});

const CircularGallery: React.FC<CircularGalleryProps> = ({
  items = [],
  bend = 3,
  textColor = '#ffffff',
  borderRadius = 0.05,
  scrollSpeed = 2,
  itemSize = 1,
  itemAspect = 0.95,
  gap = -0.07,
  containerHeight = 290,
  showTitles = true,
  snap = true,
  resetKey,
  jumpRequest,
  externalScrollDelta = 0,
  onItemClick,
  onActiveChange,
}) => {
  const { width: screenWidth } = useWindowDimensions();

  const metrics = useMemo(() => {
    const preferredW =
      screenWidth >= 900
        ? Math.min(340, screenWidth * 0.34)
        : screenWidth >= 560
          ? Math.min(285, screenWidth * 0.42)
          : Math.min(242, Math.max(166, screenWidth * 0.56));
    const titleH = showTitles ? (screenWidth >= 760 ? 48 : 42) : 7;
    const maxWFromHeight = Math.max(
      146,
      (containerHeight - titleH - 34) * Math.max(0.68, itemAspect)
    );
    const w = Math.min(preferredW, maxWFromHeight) * itemSize;
    const h = Math.round(w / Math.max(0.68, itemAspect));
    const pad = w >= 260 ? 9 : 7;
    const frameW = w + pad * 2;
    const footerH = showTitles ? (w >= 260 ? 48 : 42) : pad;
    const frameH = h + pad + footerH;
    const spacing = frameW * (1 + gap);
    const outerRadius = Math.max(26, borderRadius * Math.min(w, h) + 16);
    const innerRadius = Math.max(19, outerRadius - pad);
    return { w, h, pad, frameW, frameH, footerH, spacing, outerRadius, innerRadius };
  }, [screenWidth, containerHeight, itemSize, itemAspect, gap, borderRadius, showTitles]);

  const scrollSV = useSharedValue(0);
  const currentScrollRef = useRef(0);
  const activeSlotRef = useRef(0);
  const [centerSlot, setCenterSlot] = useState(0);
  const prevDxRef = useRef(0);
  const prevDyRef = useRef(0);
  const prevExternalRef = useRef(externalScrollDelta);

  const count = items.length;

  const syncSlot = useCallback(
    (nextSlot: number) => {
      if (nextSlot !== activeSlotRef.current) {
        activeSlotRef.current = nextSlot;
        setCenterSlot(nextSlot);
        if (count > 0) {
          const wrappedIdx = cgWrap(nextSlot, count);
          React.startTransition(() => {
            onActiveChange?.(wrappedIdx);
          });
        }
      }
    },
    [count, onActiveChange]
  );

  useEffect(() => {
    currentScrollRef.current = 0;
    activeSlotRef.current = 0;
    setCenterSlot(0);
    scrollSV.value = 0;
    onActiveChange?.(0);
  }, [resetKey, onActiveChange, scrollSV]);

  useEffect(() => {
    if (!jumpRequest || count === 0) return;
    const spacing = Math.max(1, metrics.spacing);
    const currentSlot = Math.round(currentScrollRef.current / spacing);
    const currentIdx = cgWrap(currentSlot, count);
    let delta = jumpRequest.index - currentIdx;
    if (jumpRequest.spin) {
      if (delta <= 0) delta += count;
      if (delta < 3 && count >= 4) delta += count;
    } else {
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
    }
    const targetSlot = currentSlot + delta;
    const targetPx = targetSlot * spacing;
    currentScrollRef.current = targetPx;
    scrollSV.value = withTiming(targetPx, {
      duration: jumpRequest.spin ? 420 : 280,
      easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
    });
    syncSlot(targetSlot);
  }, [jumpRequest, count, metrics.spacing, scrollSV, syncSlot]);

  useEffect(() => {
    const diff = externalScrollDelta - prevExternalRef.current;
    prevExternalRef.current = externalScrollDelta;
    if (diff !== 0) {
      const nextPx = currentScrollRef.current + diff * (scrollSpeed / 2);
      currentScrollRef.current = nextPx;
      scrollSV.value = nextPx;
      syncSlot(Math.round(nextPx / Math.max(1, metrics.spacing)));
    }
  }, [externalScrollDelta, scrollSpeed, metrics.spacing, scrollSV, syncSlot]);

  const spacingRef = useRef(metrics.spacing);
  spacingRef.current = metrics.spacing;
  const syncSlotRef = useRef(syncSlot);
  syncSlotRef.current = syncSlot;

  // Keep mounted slots centered on the LIVE animated scrollSV position at every millisecond
  // of a fast fling so cards never unmount ahead of the animation (zero blank frames).
  useAnimatedReaction(
    () => Math.round(scrollSV.value / Math.max(1, metrics.spacing)),
    (nextSlot, prevSlot) => {
      if (nextSlot !== prevSlot) {
        runOnJS(syncSlot)(nextSlot);
      }
    },
    [metrics.spacing, syncSlot]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
        onPanResponderGrant: () => {
          prevDxRef.current = 0;
          prevDyRef.current = 0;
          currentScrollRef.current = scrollSV.value;
        },
        onPanResponderMove: (_, g) => {
          const dxDelta = g.dx - prevDxRef.current;
          const dyDelta = g.dy - prevDyRef.current;
          prevDxRef.current = g.dx;
          prevDyRef.current = g.dy;
          // Down-to-up (dyDelta < 0) scrolls right-to-left (scroll increases);
          // Up-to-down (dyDelta > 0) scrolls left-to-right (scroll decreases);
          // Horizontal swipes also work identically.
          const axisDelta = Math.abs(dyDelta) > Math.abs(dxDelta) ? dyDelta : dxDelta;
          const nextPx = currentScrollRef.current - axisDelta * 1.25;
          currentScrollRef.current = nextPx;
          scrollSV.value = nextPx;
        },
        onPanResponderRelease: (_, g) => {
          prevDxRef.current = 0;
          prevDyRef.current = 0;
          const v = Math.abs(g.vy) > Math.abs(g.vx) ? g.vy : g.vx;
          const speed = Math.abs(v);
          const spacing = Math.max(1, spacingRef.current);
          // Cap max fling travel to 5 cards per flick so cards always stay within pre-mounted buffer
          const maxFlingPx = spacing * 5;
          const flingFactor = speed > 1.0 ? 260 + (speed - 1.0) * 200 : 170;
          const rawDelta = -v * flingFactor * (scrollSpeed / 2);
          const clampedDelta = Math.max(-maxFlingPx, Math.min(maxFlingPx, rawDelta));
          const projected = currentScrollRef.current + clampedDelta;
          const targetSlot = snap ? Math.round(projected / spacing) : projected / spacing;
          const finalPx = snap ? targetSlot * spacing : projected;
          const travelPx = Math.abs(finalPx - currentScrollRef.current);
          const duration = Math.min(620, Math.max(220, Math.round(200 + travelPx * 0.3)));
          currentScrollRef.current = finalPx;
          scrollSV.value = withTiming(finalPx, {
            duration,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          });
        },
      }),
    [scrollSpeed, snap, scrollSV]
  );

  const handleCardPress = useCallback(
    (item: CircularGalleryItem, index: number) => {
      onItemClick?.(item, index);
    },
    [onItemClick]
  );

  if (count === 0) return null;

  const bufferSlots = Math.max(4, Math.ceil((screenWidth / 2 + metrics.spacing * 2) / Math.max(1, metrics.spacing)));
  const slots: number[] = [];
  for (let s = centerSlot - bufferSlots; s <= centerSlot + bufferSlots; s++) {
    slots.push(s);
  }

  return (
    <View
      style={[cgStyles.root, { height: containerHeight }]}
      {...panResponder.panHandlers}
      {...(Platform.OS === 'web'
        ? ({
          onWheel: (e: any) => {
            const rawDelta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (rawDelta) {
              const spacing = Math.max(1, metrics.spacing);
              const nextPx = currentScrollRef.current + rawDelta * 0.9;
              currentScrollRef.current = nextPx;
              scrollSV.value = nextPx;
              syncSlot(Math.round(nextPx / spacing));
            }
          },
        } as any)
        : {})}
    >
      {slots.map((slot) => {
        const index = cgWrap(slot, count);
        const item = items[index];
        return (
          <CircularGalleryCard
            key={slot}
            slot={slot}
            index={index}
            item={item}
            scrollSV={scrollSV}
            spacing={metrics.spacing}
            screenWidth={screenWidth}
            containerHeight={containerHeight}
            bend={bend}
            frameW={metrics.frameW}
            frameH={metrics.frameH}
            h={metrics.h}
            pad={metrics.pad}
            footerH={metrics.footerH}
            outerRadius={metrics.outerRadius}
            innerRadius={metrics.innerRadius}
            showTitles={showTitles}
            textColor={textColor}
            onPress={handleCardPress}
          />
        );
      })}
    </View>
  );
};

const cgStyles = StyleSheet.create({
  root: {
    width: '100%',
    position: 'relative',
    overflow: 'visible',
  },
  cardSlot: {
    position: 'absolute',
    alignItems: 'center',
  },
  glassFrameShadow: {
    shadowColor: '#0A4B9C',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 0,
  },
  glassFrame: {
    flex: 1,
    borderWidth: 1,
    borderColor: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.58)',
    overflow: 'hidden',
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(22px) saturate(135%)',
        WebkitBackdropFilter: 'blur(22px) saturate(135%)',
      } as any)
      : {}),
  },
  cardBox: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    position: 'relative',
  },
  categoryTopScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '62%',
  },
  categoryCardHeaderOverlay: {
    position: 'absolute',
    top: 16,
    left: 10,
    right: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryCardTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  brandCardBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  brandCardBadgeText: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  glassFooter: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  fallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
  },
  fallbackText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  titleText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    letterSpacing: 0.1,
  },
});

export const HubbleCouponsSection: React.FC<HubbleCouponsSectionProps> = ({
  userPhone = '',
  userName = '',
  userEmail = '',
  searchQuery: externalSearch = '',
  initialBrandId,
  initialBrand,
  initialBrandNonce,
  headlessDetailOnly = false,
  onDetailClose,
  onOrderSuccess,
  onNavigate,
  isActive = true,
  onSearchOpenChange,
}) => {
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const navMetrics = getFloatingNavMetrics(winWidth, winHeight, insets.bottom);
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const isCompactPhone = winHeight < 760;
  const rScale = isTablet
    ? Math.min(1.52, Math.max(1.12, Math.min(winWidth, winHeight) / 620))
    : isCompactPhone
      ? 0.88
      : 1;
  const floatScale = isTablet ? Math.min(1.65, rScale * 1.15) : isCompactPhone ? 0.84 : 1;
  const gridCols = isTablet ? 5 : 3;
  const searchGridCols = isTablet ? 5 : 4;
  const batchSize = isTablet ? 10 : 6;
  const spotlightCount = isTablet ? 10 : 6;
  const infoBottomPadding = Math.max(
    insets.bottom,
    Platform.OS === 'ios' ? 34 : (Platform.OS === 'android' ? 36 : 16)
  );

  const { user } = useAuth();
  const router = useRouter();
  const { wallet, refreshWallet } = useWallet();
  const openWalletWithdraw = useCallback(() => {
    // Withdrawals (incl. the order-lock caution) live in the Rewards Wallet screen.
    router.push({ pathname: '/(main)/wallet', params: { tab: 'points', openWithdraw: '1' } } as any);
  }, [router]);
  const { refreshNotifications, addNotification, unreadCount, hasUnread } = useNotifications();
  const recentSearchesKey = getUserScopedKey(STORAGE_BASE_KEYS.RECENT_SEARCHES, user?.id);
  const recentSearchesKeyRef = useRef<string | null>(recentSearchesKey);
  recentSearchesKeyRef.current = recentSearchesKey;
  const activeUserPhone = userPhone || user?.phone || '';
  const activeUserName = userName || user?.name || 'Member';
  const activeUserEmail = userEmail || user?.email || (activeUserPhone ? `${activeUserPhone}@cikka.app` : 'member@cikka.app');

  const [activeCategory, setActiveCategory] = useState<string>('New Brands');
  const [activeGalleryIndex, setActiveGalleryIndex] = useState<number>(0);
  const [galleryJumpRequest, setGalleryJumpRequest] = useState<{ index: number; seq: number; spin?: boolean } | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>(externalSearch || '');
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchInputRef = useRef<TextInput | null>(null);

  // Subtle floating animation for the 4 playful 3D icons on the sky-blue hero
  const floatAnimA = useState(() => new Animated.Value(0))[0];
  const floatAnimB = useState(() => new Animated.Value(0))[0];

  // Only animate while the Rewards/coupons tab is actually on screen; a hidden tab's
  // infinite loops would otherwise keep stealing UI-thread frames from navigation.
  useEffect(() => {
    if (!isActive) return;

    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnimA, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(floatAnimA, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnimB, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(floatAnimB, {
          toValue: 0,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loopA.start();
    loopB.start();
    return () => {
      loopA.stop();
      loopB.stop();
    };
  }, [isActive, floatAnimA, floatAnimB]);

  // Silky-smooth 60fps native animated values for search bar & overlay
  const searchOverlayAnim = useState(() => new Animated.Value(0))[0];
  const cancelAnim = useState(() => new Animated.Value(0))[0];
  const tickerOpacityAnim = useState(() => new Animated.Value(externalSearch ? 0 : 1))[0];

  // Expandable hero search pill: 100% UI-thread GPU transforms, ZERO React re-renders on expand/collapse
  const heroExpandedRef = useRef(Boolean(externalSearch));
  const heroSearchProgress = useSharedValue(externalSearch ? 1 : 0);

  const expandHeroSearch = useCallback(() => {
    if (heroExpandedRef.current) return;
    heroExpandedRef.current = true;
    heroSearchProgress.value = withTiming(1, {
      duration: 210,
      easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
    });
  }, [heroSearchProgress]);

  const collapseHeroSearch = useCallback(() => {
    searchInputRef.current?.blur();
    Keyboard.dismiss();
    if (!heroExpandedRef.current) return;
    heroExpandedRef.current = false;
    heroSearchProgress.value = withTiming(0, {
      duration: 180,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [heroSearchProgress]);

  useEffect(() => {
    if (searchTerm.trim().length > 0 && !heroExpandedRef.current) {
      heroExpandedRef.current = true;
      heroSearchProgress.value = 1;
    }
  }, [searchTerm, heroSearchProgress]);

  // Auto-dismiss keyboard, blur search input, and reset search overlay when tab becomes inactive
  useEffect(() => {
    if (!isActive) {
      Keyboard.dismiss();
      searchInputRef.current?.blur();
      if (isSearchOpen) {
        setIsSearchOpen(false);
        onSearchOpenChange?.(false);
        searchOverlayAnim.setValue(0);
        cancelAnim.setValue(0);
      }
      if (!searchTerm) {
        tickerOpacityAnim.setValue(1);
        heroExpandedRef.current = false;
        heroSearchProgress.value = 0;
      }
    }
  }, [isActive, isSearchOpen, searchTerm, onSearchOpenChange, searchOverlayAnim, cancelAnim, tickerOpacityAnim, heroSearchProgress]);

  const openSearch = useCallback(() => {
    tickerOpacityAnim.setValue(0);
    setIsSearchOpen(true);
    onSearchOpenChange?.(true);
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    Animated.parallel([
      Animated.timing(searchOverlayAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cancelAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [searchOverlayAnim, cancelAnim, tickerOpacityAnim, onSearchOpenChange]);

  const closeSearch = useCallback(() => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(searchOverlayAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cancelAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(tickerOpacityAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      onSearchOpenChange?.(false);
      setIsSearchOpen(false);
      setSearchTerm('');
    });
  }, [searchOverlayAnim, cancelAnim, tickerOpacityAnim, onSearchOpenChange]);

  // Hardware back press on Android smoothly dismisses search
  useEffect(() => {
    if (!isSearchOpen) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSearch();
      return true;
    });
    return () => backHandler.remove();
  }, [isSearchOpen, closeSearch]);

  // Notify parent screen (RewardsScreen) when search opens/closes
  useEffect(() => {
    onSearchOpenChange?.(isSearchOpen);
  }, [isSearchOpen, onSearchOpenChange]);

  // Load user-scoped persistent recent searches on mount / account change
  useEffect(() => {
    setRecentSearches([]);
    if (!recentSearchesKey) return;

    let isMounted = true;
    const loadRecentSearches = async () => {
      try {
        const stored = await AsyncStorage.getItem(recentSearchesKey);
        if (stored && isMounted && recentSearchesKeyRef.current === recentSearchesKey) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setRecentSearches(parsed.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 8));
          }
        }
      } catch (e) {
        console.warn('Failed to load recent searches', e);
      }
    };
    loadRecentSearches();
    return () => {
      isMounted = false;
    };
  }, [recentSearchesKey]);

  const saveRecentSearch = useCallback(async (query: string) => {
    const clean = query.trim();
    const targetKey = recentSearchesKeyRef.current;
    if (!clean || clean.length < 2) return;
    try {
      setRecentSearches((prev) => {
        const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
        const updated = [clean, ...filtered].slice(0, 8);
        if (targetKey) {
          AsyncStorage.setItem(targetKey, JSON.stringify(updated)).catch(() => { });
        }
        return updated;
      });
    } catch (e) {
      console.warn('Failed to save recent search', e);
    }
  }, []);

  const removeRecentSearch = useCallback(async (query: string) => {
    const targetKey = recentSearchesKeyRef.current;
    try {
      setRecentSearches((prev) => {
        const updated = prev.filter((item) => item.toLowerCase() !== query.toLowerCase());
        if (targetKey) {
          AsyncStorage.setItem(targetKey, JSON.stringify(updated)).catch(() => { });
        }
        return updated;
      });
    } catch (e) {
      console.warn('Failed to remove recent search', e);
    }
  }, []);

  const clearAllRecentSearches = useCallback(async () => {
    const targetKey = recentSearchesKeyRef.current;
    try {
      setRecentSearches([]);
      if (targetKey) {
        await AsyncStorage.removeItem(targetKey);
      }
    } catch (e) {
      console.warn('Failed to clear recent searches', e);
    }
  }, []);

  // Compute recommendations dynamically from recent searches or catalog-grounded ideas
  const computedRecommendations = useMemo(() => {
    if (recentSearches.length > 0) {
      const contextualIdeas: { label: string; query: string }[] = [];
      const historyStr = recentSearches.join(' ').toLowerCase();

      if (
        historyStr.includes('food') ||
        historyStr.includes('swiggy') ||
        historyStr.includes('zomato') ||
        historyStr.includes('dining')
      ) {
        contextualIdeas.push({ label: 'Food Delivery', query: 'Food' });
        contextualIdeas.push({ label: 'Zomato Dining', query: 'Zomato' });
        contextualIdeas.push({ label: 'Swiggy Instamart', query: 'Swiggy' });
      }
      if (
        historyStr.includes('fashion') ||
        historyStr.includes('myntra') ||
        historyStr.includes('ajio')
      ) {
        contextualIdeas.push({ label: 'Top Fashion Deals', query: 'Fashion' });
        contextualIdeas.push({ label: 'Myntra Trends', query: 'Myntra' });
      }
      if (
        historyStr.includes('grocery') ||
        historyStr.includes('zepto') ||
        historyStr.includes('mart')
      ) {
        contextualIdeas.push({ label: 'Quick Groceries', query: 'Zepto' });
        contextualIdeas.push({ label: 'Supermarket Savings', query: 'Grocery' });
      }
      if (historyStr.includes('jewel') || historyStr.includes('gold')) {
        contextualIdeas.push({ label: 'Gold Jewellery', query: 'Jewellery' });
        contextualIdeas.push({ label: 'Kalyan Jewellers', query: 'Kalyan' });
      }
      if (
        historyStr.includes('travel') ||
        historyStr.includes('flight') ||
        historyStr.includes('hotel')
      ) {
        contextualIdeas.push({ label: 'Flight & Hotels', query: 'Travel' });
        contextualIdeas.push({ label: 'MakeMyTrip Deals', query: 'MakeMyTrip' });
      }

      const combined = [...contextualIdeas];
      const existingLabels = new Set(combined.map((c) => c.label.toLowerCase()));
      for (const idea of DEFAULT_CATALOG_IDEAS) {
        if (!existingLabels.has(idea.label.toLowerCase())) {
          combined.push(idea);
        }
      }
      return combined.slice(0, 8);
    }

    return DEFAULT_CATALOG_IDEAS.slice(0, 8);
  }, [recentSearches]);



  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [allCatalogBrands, setAllCatalogBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cardShareBrand, setCardShareBrand] = useState<BrandItem | null>(null);
  const handledDeepLinkBrandRef = useRef<string | null>(null);
  const searchDebounceRef = useRef<any>(null);

  // Helper: Map raw Hubble API item into BrandItem format
  const mapApiBrandToItem = useCallback((b: any): BrandItem => ({
    id: b.id,
    title: b.title || 'Brand Voucher',
    brandDescription: b.brandDescription || '',
    category: (Array.isArray(b.category) && b.category[0]) || 'GIFT CARD',
    categories: Array.isArray(b.category) ? b.category : [b.category || 'GIFT CARD'],
    subCategory: b.subCategory || 'GIFT CARD',
    tags: Array.isArray(b.tags) ? b.tags : [],
    cardType: b.cardType || 'CARD_AND_PIN_NO_SECURED',
    redemptionType: b.redemptionType === 'OFFLINE' ? 'Offline' : 'Online',
    voucherExpiryInMonths: typeof b.voucherExpiryInMonths === 'number' ? b.voucherExpiryInMonths : 12,
    logoUrl: b.logoUrl || b.thumbnailUrl || b.iconImageUrl,
    iconImageUrl: b.iconImageUrl,
    thumbnailUrl: b.thumbnailUrl,
    defaultDenomination: b.amountRestrictions?.minOrderAmount || 250,
    denominationType: b.denominationType,
    amountRestrictions: b.amountRestrictions,
    discountPercentage: b.discountPercentage || 0,
    termsAndConditions: b.termsAndConditions || [],
    howToUseInstructions: b.howToUseInstructions || [],
    usageInstructions: b.usageInstructions,
    tncDetailed: b.tncDetailed,
  }), []);

  // Helper: Query parameter for category tab
  const getCategoryParam = (cat: string): string => {
    if (cat === 'All Categories' || cat === 'New Brands') return '&category=NEW_BRANDS';
    if (cat === 'Hot Deals') return '&category=HOT_DEALS';
    if (cat === 'Grocery') return '&category=GROCERY';
    if (cat === 'One Stop') return '&category=ONE_STOP_SHOPS';
    if (cat === 'Fashion') return '&category=FASHION';
    if (cat === 'Dining' || cat === 'Beverages' || cat === 'Food') return '&category=FOOD';
    if (cat === 'Travel') return '&category=TRAVEL_AND_TRANSPORT';
    if (cat === 'Gaming') return '&category=GAMING';
    if (cat && cat !== 'All') {
      return `&category=${encodeURIComponent(cat.toUpperCase().replace(/\s+/g, '_'))}`;
    }
    return '';
  };



  // Detail & Redemption Flow State
  const [selectedBrand, setSelectedBrand] = useState<BrandItem | null>(null);
  const [denomination, setDenomination] = useState<number>(100);
  const [showDenomPicker, setShowDenomPicker] = useState<boolean>(false);

  // Custom Amount Editing State (Capped at max ₹25,000)
  const [isAmountFocused, setIsAmountFocused] = useState<boolean>(false);
  const [customAmountInput, setCustomAmountInput] = useState<string>('100');
  const [customAmountError, setCustomAmountError] = useState<string | null>(null);
  const customInputRef = useRef<TextInput | null>(null);

  // Scroll Nav Visibility Hook (actions only, no state churn re-renders)
  const { onScrollHandler, onScrollEndHandler, setForceHideNav, resetNavScroll } = useNavScrollHandlers();

  // Hide global bottom navigation bar whenever search view or brand modal is open
  useEffect(() => {
    if (isSearchOpen || !!selectedBrand) {
      setForceHideNav(true);
    } else {
      setForceHideNav(false);
    }
    return () => {
      setForceHideNav(false);
    };
  }, [isSearchOpen, selectedBrand, setForceHideNav]);

  // Scroll Refs for content area and category pills
  const gridScrollRef = useRef<ScrollView | null>(null);
  const categoryPillsScrollRef = useRef<ScrollView | null>(null);

  const realCouponSource = useMemo(() => {
    const raw =
      brands.length > 0
        ? brands
        : allCatalogBrands.length > 0
          ? allCatalogBrands
          : INITIAL_FEATURED_BRANDS;
    return orderBrandsForCircularWheel(raw);
  }, [brands, allCatalogBrands]);

  // Show brand coupons directly on the wheel (category showcase screen removed)
  const isCategoryBrowseMode = false;

  const brandGalleryItems = useMemo<CircularGalleryItem[]>(
    () =>
      realCouponSource.map((b) => ({
        id: b.id,
        image:
          resolveApiImageUrl(b.thumbnailUrl || b.iconImageUrl || b.logoUrl) ||
          '',
        text: b.title,
        subtitle:
          b.discountPercentage && b.discountPercentage > 0
            ? `Save ${b.discountPercentage}% · CI Pts`
            : 'Redeem with CI Points',
        cardMode: 'brand',
        description:
          b.discountPercentage && b.discountPercentage > 0
            ? `Up to ${b.discountPercentage}% off · Redeem Against CI Points`
            : 'Redeem Against CI Points',
        alt: b.title,
      })),
    [realCouponSource]
  );

  // When any category is opened, reset scroll position so the screen starts from the beginning
  useEffect(() => {
    gridScrollRef.current?.scrollTo({ y: 0, animated: false });
    resetNavScroll();

    // Scroll active category pill into view in the top category bar
    const catIdx = CATEGORIES.indexOf(activeCategory);
    if (catIdx >= 0 && categoryPillsScrollRef.current) {
      const approxX = Math.max(0, catIdx * 90 - 40);
      categoryPillsScrollRef.current.scrollTo({ x: approxX, animated: true });
    }
  }, [activeCategory, resetNavScroll]);

  const brandAmountRules = getBrandAmountRules(selectedBrand);

  const handleInlineAmountChange = (text: string) => {
    const rules = brandAmountRules;
    const cleanNum = text.replace(/[^0-9]/g, '');
    setCustomAmountInput(cleanNum);
    if (!cleanNum) {
      setCustomAmountError(
        rules.fixed
          ? `Available: ${rules.fixed.map((d) => `₹${d.toLocaleString()}`).join(', ')}`
          : `Min ₹${rules.min.toLocaleString()} • Max ₹${rules.max.toLocaleString()}`
      );
      return;
    }
    const val = parseInt(cleanNum, 10);
    if (rules.fixed) {
      if (rules.fixed.includes(val)) {
        setDenomination(val);
        setCustomAmountError(null);
      } else {
        setCustomAmountError(`Available: ${rules.fixed.map((d) => `₹${d.toLocaleString()}`).join(', ')}`);
      }
      return;
    }
    if (val > rules.max) {
      setCustomAmountInput(String(rules.max));
      setDenomination(rules.max);
      setCustomAmountError(`Max value is ₹${rules.max.toLocaleString()}`);
    } else if (val < rules.min) {
      setCustomAmountError(`Min value is ₹${rules.min.toLocaleString()}`);
    } else {
      setDenomination(val);
      setCustomAmountError(null);
    }
  };

  const handleInlineAmountBlur = () => {
    setIsAmountFocused(false);
    const parsed = parseInt(customAmountInput, 10);
    const next = snapToBrandAmount(isNaN(parsed) ? brandAmountRules.presets[0] : parsed, brandAmountRules);
    setCustomAmountInput(String(next));
    setDenomination(next);
    setCustomAmountError(null);
  };

  // Modals state
  const [confirmModalVisible, setConfirmModalVisible] = useState<boolean>(false);
  const [isRedeeming, setIsRedeeming] = useState<boolean>(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  // Success voucher state
  const [generatedVoucher, setGeneratedVoucher] = useState<{
    cardNumber: string;
    cardPin?: string;
    validTill?: string;
    amount: number;
    timestamp: string;
    brand: BrandItem;
  } | null>(null);

  // Info sheet states (How to redeem, terms) & 3D ticket flip state
  const [infoModalType, setInfoModalType] = useState<'none' | 'redeem' | 'terms'>('none');
  const [ticketBackSide, setTicketBackSide] = useState<'none' | 'redeem' | 'terms'>('none');
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [showHelpSupport, setShowHelpSupport] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<'card' | 'pin' | null>(null);
  const later = useSafeTimeout();
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  // Animations
  const sheetOffscreenY = Math.max(winHeight || 950, 950);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(sheetOffscreenY)).current;
  const infoFadeAnim = useRef(new Animated.Value(0)).current;
  const infoSlideAnim = useRef(new Animated.Value(sheetOffscreenY)).current;
  const ticketFlipAnim = useRef(new Animated.Value(0)).current;

  // Closing animation state for progressive blur fade-out
  const [isClosingConfirm, setIsClosingConfirm] = useState(false);
  const [isClosingInfo, setIsClosingInfo] = useState(false);

  // Sync external search only when non-empty string provided from outside
  useEffect(() => {
    if (externalSearch && externalSearch.trim() !== '' && externalSearch !== searchTerm) {
      setSearchTerm(externalSearch);
    }
  }, [externalSearch]);

  // Helper: Filter brands locally if remote category query returns 0 brands
  const filterLocalCategory = useCallback((pool: BrandItem[], categoryName: string): BrandItem[] => {
    const cat = categoryName.toUpperCase().trim();
    if (cat === 'ALL CATEGORIES' || cat === 'NEW BRANDS' || cat === 'ALL') return pool;
    if (cat === 'HOT DEALS') {
      return [...pool]
        .filter((b) => (b.discountPercentage && b.discountPercentage >= 3.0) || (b.tags || []).some((t) => t.toUpperCase().includes('DEAL')))
        .sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0));
    }
    if (cat === 'GROCERY') {
      return pool.filter((b) => {
        const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
        const tags = (b.tags || []).map((t) => String(t).toUpperCase());
        return (
          cats.some((c) => ['GROCERY', 'SUPERMARKET', 'INSTAMART'].includes(c)) ||
          tags.some((t) => ['GROCERY', 'SUPERMARKET', 'INSTAMART', 'DAILY'].includes(t))
        );
      });
    }
    if (cat === 'ONE STOP') {
      return pool.filter((b) => {
        const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
        const tags = (b.tags || []).map((t) => String(t).toUpperCase());
        return (
          cats.some((c) => ['ONE_STOP_SHOPS', 'SHOPPING', 'RETAIL', 'ELECTRONICS', 'FURNISHING'].includes(c)) ||
          tags.some((t) => ['SHOPPING', 'ELECTRONICS', 'FURNISHING', 'MEGASTORE'].includes(t))
        );
      });
    }
    if (cat === 'TRAVEL') {
      return pool.filter((b) => {
        const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
        const tags = (b.tags || []).map((t) => String(t).toUpperCase());
        return (
          cats.some((c) => ['TRAVEL', 'TRAVEL_AND_TRANSPORT', 'TRANSPORT', 'HOTELS'].includes(c)) ||
          tags.some((t) => ['TRAVEL', 'FLIGHTS', 'HOTELS', 'COMMUTE'].includes(t))
        );
      });
    }
    if (cat === 'DINING' || cat === 'BEVERAGES' || cat === 'FOOD') {
      return pool.filter((b) => {
        const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
        const tags = (b.tags || []).map((t) => String(t).toUpperCase());
        return (
          cats.some((c) => ['FOOD', 'BEVERAGES', 'DINING', 'RESTAURANTS', 'FOOD_AND_DINING'].includes(c)) ||
          tags.some((t) => ['FOOD', 'BEVERAGES', 'DINING', 'COFFEE'].includes(t))
        );
      });
    }
    if (cat === 'FASHION') {
      return pool.filter((b) => {
        const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
        const tags = (b.tags || []).map((t) => String(t).toUpperCase());
        return (
          cats.some((c) => ['FASHION', 'FOOTWEAR', 'BEAUTY', 'JEWELLERY'].includes(c)) ||
          tags.some((t) => ['FASHION', 'CLOTHING', 'BEAUTY'].includes(t))
        );
      });
    }
    if (cat === 'GAMING') {
      return pool.filter((b) => {
        const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
        const tags = (b.tags || []).map((t) => String(t).toUpperCase());
        return (
          cats.some((c) => ['GAMING', 'ENTERTAINMENT'].includes(c)) ||
          tags.some((t) => ['GAMING', 'GAMES', 'PLAYSTATION', 'STEAM'].includes(t))
        );
      });
    }
    return pool;
  }, []);

  const categoryShowcaseGalleryItems = useMemo<CircularGalleryItem[]>(() => {
    const pool = allCatalogBrands.length > 0 ? allCatalogBrands : INITIAL_FEATURED_BRANDS;
    return CATEGORY_SHOWCASE_ITEMS.map((item) => {
      const matchedCount = filterLocalCategory(pool, item.key).length;
      const partnerCount =
        allCatalogBrands.length > 0 && matchedCount > 0 ? matchedCount : 0;
      return {
        id: `cat_${item.key}`,
        catKey: item.key,
        cardMode: 'category',
        bgColor: item.bgColor,
        image: item.image,
        text: item.label,
        subtitle: partnerCount > 0 ? `${partnerCount} ${partnerCount === 1 ? "partner" : "partners"}` : "",
        alt: item.label,
      };
    });
  }, [allCatalogBrands, filterLocalCategory]);

  const circularGalleryItems = useMemo<CircularGalleryItem[]>(
    () => (isCategoryBrowseMode ? categoryShowcaseGalleryItems : brandGalleryItems),
    [isCategoryBrowseMode, categoryShowcaseGalleryItems, brandGalleryItems]
  );

  const handleCarouselActiveChange = useCallback((idx: number) => {
    setActiveGalleryIndex(idx);
  }, []);

  const handlePaginationDotPress = useCallback((idx: number) => {
    setActiveGalleryIndex(idx);
    setGalleryJumpRequest((prev) => ({ index: idx, seq: (prev?.seq || 0) + 1 }));
  }, []);

  const sanitizeHubbleError = (err: unknown): string => {
    const raw = String((err as any)?.message || err || 'Request failed');
    return /<!doctype|<html\b/i.test(raw)
      ? 'Upstream coupon service temporarily unavailable (HTTP 502)'
      : raw;
  };

  // Fetch category brands with instant local seeding so category transitions have zero loading flicker
  const fetchCategoryBrands = async (categoryName: string) => {
    const pool = allCatalogBrands.length > 0 ? allCatalogBrands : INITIAL_FEATURED_BRANDS;
    const immediateLocal = filterLocalCategory(pool, categoryName);
    if (immediateLocal.length > 0) {
      setBrands(immediateLocal);
    }

    return await runTryAsync(async () => {
      setLoading(immediateLocal.length === 0);
      setFailedLogos({});
      const catParam = getCategoryParam(categoryName);
      const res = await apiRequest(`/hubble/brands?limit=1000${catParam}`, { timeoutMs: 25000 });
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map(mapApiBrandToItem);
        setBrands(mapped);
      } else if (immediateLocal.length === 0) {
        setBrands(pool);
      }
    }, async (err: any) => {
      console.warn('[HubbleCoupons] Failed to fetch category brands:', sanitizeHubbleError(err));
      if (immediateLocal.length === 0) {
        setBrands(INITIAL_FEATURED_BRANDS);
      }
    }, async () => {
      setLoading(false);
    });
  };

  // Fetch full catalog in background on mount for instant zero-latency search
  const fetchFullCatalog = async () => {
    try {
      const res = await apiRequest('/hubble/brands?limit=1000', { timeoutMs: 25000 });
      if (res && res.data && Array.isArray(res.data)) {
        const mapped = res.data.map(mapApiBrandToItem);
        setAllCatalogBrands(mapped);
        setCachedHubbleBrands(mapped);
        setBrands((prev) => (prev.length === 0 ? mapped : prev));
      }
    } catch (err: any) {
      console.warn('[HubbleCoupons] Failed to fetch full catalog:', sanitizeHubbleError(err));
    }
  };

  // Initial load
  useEffect(() => {
    fetchCategoryBrands(activeCategory);
    fetchFullCatalog();
  }, []);

  // Auto-open brand when launched from a universal / deep link (/rewards/coupon/:id) or All Categories
  useEffect(() => {
    const rawTarget = String(initialBrandId || initialBrand?.id || '').trim();
    if (!rawTarget) {
      handledDeepLinkBrandRef.current = null;
      return;
    }
    const requestKey = `${rawTarget}::${initialBrandNonce ?? ''}`;
    if (handledDeepLinkBrandRef.current === requestKey) return;
    const pool = [...allCatalogBrands, ...brands, ...INITIAL_FEATURED_BRANDS];
    const targetLower = rawTarget.toLowerCase();
    const matched = pool.find(
      (b) =>
        b.id.toLowerCase() === targetLower ||
        b.title.toLowerCase() === targetLower ||
        b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') === targetLower
    );
    // Prefer the full catalogue entry; otherwise open the brand object we were handed,
    // so the page opens immediately instead of waiting for the catalogue to load.
    const target = matched || (initialBrand && initialBrand.id ? initialBrand : null);
    if (target) {
      handledDeepLinkBrandRef.current = requestKey;
      if (headlessDetailOnly) {
        handleSelectBrand(target);
        return;
      }
      const timer = setTimeout(() => {
        handleSelectBrand(target);
      }, 180);
      return () => clearTimeout(timer);
    }
  }, [initialBrandId, initialBrand, initialBrandNonce, headlessDetailOnly, allCatalogBrands, brands]);

  // When active category changes, fetch brands for that category
  useEffect(() => {
    fetchCategoryBrands(activeCategory);
  }, [activeCategory]);

  // Debounced server search for searchTerm
  useEffect(() => {
    if (!searchTerm.trim()) return;

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = setTimeout(async () => {
      try {
        const q = searchTerm.trim();
        const res = await apiRequest(`/hubble/brands?limit=80&q=${encodeURIComponent(q)}`);
        if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map(mapApiBrandToItem);
          setAllCatalogBrands((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const newItems = mapped.filter((m: BrandItem) => !existingIds.has(m.id));
            return newItems.length > 0 ? [...prev, ...newItems] : prev;
          });
        }
      } catch (err: any) {
        console.warn('[HubbleCoupons] Debounced search error:', err.message);
      }
    }, 200);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchTerm]);

  const handleSelectBrand = (brand: BrandItem) => {
    Keyboard.dismiss();
    searchOverlayAnim.setValue(0);
    cancelAnim.setValue(0);
    tickerOpacityAnim.setValue(1);
    onSearchOpenChange?.(false);
    setIsSearchOpen(false);
    setTicketBackSide('none');
    ticketFlipAnim.setValue(0);
    setSelectedBrand(brand);
    // Start on an amount this brand actually sells (Hubble rejects anything else).
    const rules = getBrandAmountRules(brand);
    const preferred = rules.presets.includes(100) ? 100 : rules.presets[0];
    const initialDenom = snapToBrandAmount(preferred ?? 100, rules);
    setDenomination(initialDenom);
    setCustomAmountInput(String(initialDenom));
    setCustomAmountError(null);
    setRedeemError(null);
    refreshWallet().catch(() => { });
  };

  const closeDetailModal = () => {
    setSelectedBrand(null);
    setShowDenomPicker(false);
    setTicketBackSide('none');
    ticketFlipAnim.setValue(0);
    onDetailClose?.();
  };

  // Coupon valuation matching backend POST /hubble/orders (6 CI Points = ₹1 face value)
  const calculatedPts = rupeesToCiPoints(denomination);
  // Reward Store spends MAIN CI points only; the rest sits in the Rewards Wallet until withdrawn.
  const availableCiPoints = Number(wallet?.mainCiPoints ?? 0);
  const walletOnlyPoints = Math.max(0, Number(wallet?.ciPoints ?? 0));
  const hasSufficientPoints = availableCiPoints >= calculatedPts;
  const pointsShortfall = Math.max(0, calculatedPts - availableCiPoints);

  const openConfirmModal = () => {
    if (!hasSufficientPoints) {
      setRedeemError(
        `Insufficient CI Points. You need ${calculatedPts.toLocaleString()} CI Pts (Available: ${availableCiPoints.toLocaleString()} CI Pts).`
      );
      return;
    }
    setIsClosingConfirm(false);
    setRedeemError(null);
    fadeAnim.setValue(0);
    slideAnim.setValue(sheetOffscreenY);
    setConfirmModalVisible(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 240,
        mass: 0.8,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  };

  const swipeTranslateX = useRef(new Animated.Value(0)).current;
  const swipeTextOpacity = useRef(
    swipeTranslateX.interpolate({
      inputRange: [0, 20, 110],
      outputRange: [1, 0.85, 0],
      extrapolate: 'clamp',
    })
  ).current;
  const swipeTextTranslateX = useRef(
    swipeTranslateX.interpolate({
      inputRange: [0, 110],
      outputRange: [0, 14],
      extrapolate: 'clamp',
    })
  ).current;
  const swipeChevronsOpacity = useRef(
    swipeTranslateX.interpolate({
      inputRange: [0, 70, 160],
      outputRange: [1, 0.45, 0],
      extrapolate: 'clamp',
    })
  ).current;
  const swipeTrackWidthRef = useRef(280);
  const openConfirmModalRef = useRef(openConfirmModal);
  openConfirmModalRef.current = openConfirmModal;
  const hasSufficientPointsRef = useRef(hasSufficientPoints);
  hasSufficientPointsRef.current = hasSufficientPoints;

  const redeemSwipePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => hasSufficientPointsRef.current,
        onMoveShouldSetPanResponder: (_, g) =>
          hasSufficientPointsRef.current && Math.abs(g.dx) > 4,
        onPanResponderMove: (_, g) => {
          const maxDrag = Math.max(swipeTrackWidthRef.current - 70, 120);
          const clamped = Math.max(0, Math.min(maxDrag, g.dx));
          swipeTranslateX.setValue(clamped);
        },
        onPanResponderRelease: (_, g) => {
          const maxDrag = Math.max(swipeTrackWidthRef.current - 70, 120);
          if (g.dx >= maxDrag * 0.9 && hasSufficientPointsRef.current) {
            // Completed swipe: glide the handle to the very end, then open the confirm sheet,
            // and only afterwards return the handle to the start.
            Animated.timing(swipeTranslateX, {
              toValue: maxDrag,
              duration: 120,
              useNativeDriver: Platform.OS !== 'web',
            }).start(() => {
              openConfirmModalRef.current();
              setTimeout(() => {
                Animated.timing(swipeTranslateX, {
                  toValue: 0,
                  duration: 200,
                  useNativeDriver: Platform.OS !== 'web',
                }).start();
              }, 350);
            });
            return;
          }
          Animated.spring(swipeTranslateX, {
            toValue: 0,
            damping: 20,
            stiffness: 260,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(swipeTranslateX, {
            toValue: 0,
            damping: 20,
            stiffness: 260,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        },
      }),
    [swipeTranslateX]
  );

  const closeConfirmModal = () => {
    setIsClosingConfirm(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(slideAnim, {
        toValue: sheetOffscreenY,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setConfirmModalVisible(false);
      setIsClosingConfirm(false);
    });
  };

  const openInfoModal = (type: 'redeem' | 'terms') => {
    setIsClosingInfo(false);
    setInfoModalType(type);
    infoFadeAnim.setValue(0);
    infoSlideAnim.setValue(sheetOffscreenY);
    Animated.parallel([
      Animated.timing(infoFadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(infoSlideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 240,
        mass: 0.8,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  };

  const closeInfoModal = () => {
    setIsClosingInfo(true);
    Animated.parallel([
      Animated.timing(infoFadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(infoSlideAnim, {
        toValue: sheetOffscreenY,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setInfoModalType('none');
      setIsClosingInfo(false);
    });
  };

  const flipTicketTo = (side: 'redeem' | 'terms') => {
    ticketFlipAnim.stopAnimation();
    setTicketBackSide(side);
    Animated.timing(ticketFlipAnim, {
      toValue: side === 'redeem' ? 1 : -1,
      duration: 400,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const flipTicketBack = () => {
    ticketFlipAnim.stopAnimation();
    Animated.timing(ticketFlipAnim, {
      toValue: 0,
      duration: 380,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished) setTicketBackSide('none');
    });
  };


  // Perform server-to-server redemption via Hubble REST API
  const handleExecuteRedeem = async () => {
    if (!selectedBrand || isRedeeming) return;
    if (availableCiPoints < calculatedPts) {
      setRedeemError(
        `Insufficient CI Points. Required: ${calculatedPts.toLocaleString()} CI Pts, Available: ${availableCiPoints.toLocaleString()} CI Pts.`
      );
      return;
    }

    return await runTryAsync(async () => {
      setIsRedeeming(true);
      setRedeemError(null);

      const orderPayload = {
        productId: selectedBrand.id,
        brandTitle: selectedBrand.title,
        // The server computes denomination x quantity itself; `amount` is never sent.
        denomination: denomination,
        quantity: 1,
        customerDetails: {
          name: activeUserName,
          phoneNumber: activeUserPhone,
          email: activeUserEmail,
        },
      };

      // One key per redeem attempt: if the request is retried (timeout, double tap) the server sees the
      // same key and never takes the points twice.
      const idempotencyKey = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      const result = await apiRequest('/hubble/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify(orderPayload),
      });

      if (result && (result.pending === true || result.status === 'PENDING_RECONCILE')) {
        // 202: the partner did not answer in time. Points stay debited; they are refunded only if it fails.
        setTicketBackSide('none');
        ticketFlipAnim.setValue(0);
        closeConfirmModal();
        closeDetailModal();
        refreshWallet().catch(() => { });
        refreshNotifications?.().catch(() => { });
        addNotification({
          category: 'rewards',
          type: 'COUPON_PENDING',
          title: `Voucher being confirmed · ${selectedBrand?.title || 'Brand'}`,
          desc: "Your voucher is being confirmed; we'll notify you. Points are not refunded unless it fails.",
          actionText: 'View Coupons',
          actionScreen: 'my-coupons',
          metadata: { brand: selectedBrand?.title || '' },
        });
        setRedeemError(null);
        Alert.alert('Voucher being confirmed', "Your voucher is being confirmed; we'll notify you. Points are not refunded unless it fails.");
        return;
      }

      if (result && result.data && Array.isArray(result.data.vouchers) && result.data.vouchers.length > 0) {
        const v = result.data.vouchers[0];
        const now = new Date();
        const formattedDate =
          now.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }) +
          ' at ' +
          now
            .toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
            .toLowerCase();

        const successData = {
          cardNumber: v.cardNumber || '',
          cardPin: v.cardPin || (v.pin ? String(v.pin) : ''),
          validTill: formatVoucherValidTill(v.validTill),
          amount: denomination,
          timestamp: formattedDate,
          brand: selectedBrand,
        };

        setTicketBackSide('none');
        ticketFlipAnim.setValue(0);
        setGeneratedVoucher(successData);
        closeConfirmModal();
        closeDetailModal();
        refreshWallet().catch(() => { });
        refreshNotifications?.().catch(() => { });
        addNotification({
          category: 'rewards',
          type: 'COUPON_REDEEMED',
          title: `Voucher Unlocked · ${selectedBrand?.title || 'Brand'}`,
          desc: `Your ₹${denomination} ${selectedBrand?.title || ''} gift voucher is ready in My Coupons.`,
          actionText: 'View Coupon',
          actionScreen: 'my-coupons',
          metadata: { brand: selectedBrand?.title || '' },
        });
        onOrderSuccess?.(result.data);
      } else {
        throw new Error(result?.error || 'Voucher redemption server busy, pls try again later');
      }
    }, async (err: any) => {
      console.error('[HubbleCoupons] Order redemption failed:', err);
      const rawMsg = String(err?.message || '');
      const isInsufficientPts = /insufficient\s*(ci\s*)?points|not\s+enough\s*(ci\s*)?points/i.test(rawMsg);
      const bodyMsg = String(err?.body?.error || '');
      const isMismatch = err?.status === 400 && /mismatch|denomination|quantity/i.test(`${rawMsg} ${bodyMsg}`);
      setRedeemError(
        isInsufficientPts
          ? rawMsg
          : isMismatch
            ? 'This voucher value is not available. Please pick the denomination again and retry.'
            : 'Voucher redemption server busy, pls try again later'
      );
    }, async () => {
      setIsRedeeming(false);
    });
  };

  // Copy to clipboard helper
  const handleCopy = async (text: string, field: 'card' | 'pin') => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedField(field);
      later(() => setCopiedField(null), 2000);
    } catch (e) {
      console.warn('Copy failed:', e);
    }
  };

  // Share helper: opens custom BrandVoucherShareModal with brand logo, copy link, and social channels
  const handleShare = () => {
    setIsShareModalOpen(true);
  };

  // Brand Logo & Photo Renderer: Handles Hero (Detail Modal) and Tile Card with intelligent candidate fallback cascade
  const renderBrandLogo = (brand: BrandItem, isHero: boolean = false) => {
    const brandKey = brand.id || brand.title;

    if (!isHero) {
      // In tile card: Candidate order: thumbnailUrl -> iconImageUrl -> logoUrl
      const tileCandidates = [brand.thumbnailUrl, brand.iconImageUrl, brand.logoUrl].filter(Boolean) as string[];
      const validTileCandidate = tileCandidates.find(
        (c) => !failedLogos[`tile_${brandKey}_${c}`]
      );
      const resolvedTileUrl = resolveApiImageUrl(validTileCandidate);

      if (resolvedTileUrl) {
        return (
          <ExpoImage
            source={{ uri: resolvedTileUrl }}
            style={styles.tileImage}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            onError={() => {
              if (validTileCandidate) {
                setFailedLogos((prev) => ({ ...prev, [`tile_${brandKey}_${validTileCandidate}`]: true }));
              }
            }}
          />
        );
      }

      // Elegant tile fallback background with monogram
      const tileInitials = (brand.title || 'CI').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
      return (
        <LinearGradient
          colors={['#2D1B69', '#14121F']}
          style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
        >
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18, fontWeight: '800' }}>{tileInitials}</Text>
        </LinearGradient>
      );
    }

    // In detail hero: Candidate order: logoUrl -> iconImageUrl -> thumbnailUrl
    const heroCandidates = [brand.logoUrl, brand.iconImageUrl, brand.thumbnailUrl].filter(Boolean) as string[];
    const validHeroCandidate = heroCandidates.find(
      (c) => !failedLogos[`hero_${brandKey}_${c}`]
    );
    const resolvedHeroUrl = resolveApiImageUrl(validHeroCandidate);

    if (resolvedHeroUrl) {
      return (
        <View style={styles.heroLogoImageContainer}>
          <ExpoImage
            source={{ uri: resolvedHeroUrl }}
            style={styles.heroLogoImage}
            contentFit="contain"
            transition={150}
            cachePolicy="memory-disk"
            onError={() => {
              if (validHeroCandidate) {
                setFailedLogos((prev) => ({ ...prev, [`hero_${brandKey}_${validHeroCandidate}`]: true }));
              }
            }}
          />
        </View>
      );
    }

    // If all remote image candidates have failed or none are provided, render custom brand badge or luxury emblem
    const titleLower = brand.title.toLowerCase();

    // 1. MakeMyTrip (make in white, my in red, trip in white with FLIGHTS & HOTELS below)
    if (titleLower.includes('makemytrip') || titleLower.includes('mmt')) {
      return (
        <View style={styles.mmtLogoWrap}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.mmtMakeText}>make</Text>
            <Text style={styles.mmtMyText}>my</Text>
            <Text style={styles.mmtTripText}>trip</Text>
          </View>
          <Text style={styles.mmtSubText}>FLIGHTS & HOTELS</Text>
        </View>
      );
    }

    // 2. PlayStation (PlayStation icon with PLAYSTATION text below)
    if (titleLower.includes('playstation')) {
      return (
        <View style={styles.playstationLogoWrap}>
          <CikkaIcon name="Gamepad2" size={36} color="#818CF8" />
          <Text style={styles.playstationLabelText}>PLAYSTATION</Text>
        </View>
      );
    }

    // 3. Apple Gift (White Apple icon with APPLE GIFT text below)
    if (titleLower.includes('apple')) {
      return (
        <View style={styles.appleLogoWrap}>
          <CikkaIcon name="Apple" size={36} color="#FFFFFF" />
          <Text style={styles.appleLabelText}>APPLE GIFT</Text>
        </View>
      );
    }

    // 4. Swiggy (Signature Orange SWIGGY text)
    if (titleLower.includes('swiggy')) {
      return (
        <View style={styles.swiggyLogoWrap}>
          <Text style={styles.swiggyLogoText}>SWIGGY</Text>
        </View>
      );
    }

    // 5. Myntra (Stylized Pink M with MYNTRA text below)
    if (titleLower.includes('myntra')) {
      return (
        <View style={styles.myntraLogoWrap}>
          <Text style={styles.myntraMLogo}>M</Text>
          <Text style={styles.myntraLabelText}>MYNTRA</Text>
        </View>
      );
    }

    // 6. Starbucks (Green Coffee Mug with Steam and STARBUCKS text below)
    if (titleLower.includes('starbucks')) {
      return (
        <View style={styles.starbucksLogoWrap}>
          <CikkaIcon name="Coffee" size={40} color="#10B981" />
          <Text style={styles.starbucksLabelText}>STARBUCKS</Text>
        </View>
      );
    }

    // 7. Amazon (Yellow circle + a + AMAZON)
    if (titleLower.includes('amazon')) {
      return (
        <View style={styles.amazonLogoWrap}>
          <View style={styles.amazonSmileCircle}>
            <Text style={styles.amazonSmileText}>a</Text>
          </View>
          <Text style={styles.amazonLabelText}>AMAZON</Text>
        </View>
      );
    }

    // 8. Zomato (Signature red script)
    if (titleLower.includes('zomato')) {
      return <Text style={styles.zomatoLogoText}>zomato</Text>;
    }

    // 9. Uber
    if (titleLower.includes('uber')) {
      return (
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 32, fontWeight: '900', letterSpacing: -1 }}>Uber</Text>
        </View>
      );
    }

    // 10. High-Fidelity Branded Monogram Capsule
    const emblemInitials = (brand.title || 'CI').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
    return (
      <View style={styles.genericLogoWrap}>
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.35)', 'rgba(91, 33, 182, 0.2)']}
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: 'rgba(167, 139, 250, 0.4)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 6,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: 0.5 }}>
            {emblemInitials}
          </Text>
        </LinearGradient>
        <Text style={styles.genericLogoText} numberOfLines={1}>{brand.title}</Text>
      </View>
    );
  };

  // Category Label helper matching exact photo labels (e.g. "New Brands", "Electronics", "One Stop Shops")
  const getCategoryLabel = (brand: BrandItem) => {
    const rawCat = brand.subCategory || brand.category || '';
    if (!rawCat) return '';
    return rawCat
      .toLowerCase()
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Memoized search and category display with smart keyword & relatable brand matching
  const smartSearchState = useMemo(() => {
    const rawQ = searchTerm.trim();
    if (!rawQ) {
      return { results: brands, isRelatedFallback: false };
    }
    const sourcePool = allCatalogBrands.length > 0 ? allCatalogBrands : brands;
    return smartSearchCoupons(sourcePool, rawQ);
  }, [brands, allCatalogBrands, searchTerm]);

  const displayedBrands = smartSearchState.results;
  const isSearchRelatedFallback = smartSearchState.isRelatedFallback;

  // Top Brands list matching Photo 2
  const topBrandsList = useMemo(() => {
    return TOP_BRAND_CONFIGS.map((cfg) => {
      const found =
        allCatalogBrands.find((b) =>
          b.title.toLowerCase().includes(cfg.match.toLowerCase())
        ) ||
        brands.find((b) =>
          b.title.toLowerCase().includes(cfg.match.toLowerCase())
        );

      if (found) {
        return {
          id: found.id,
          title: cfg.title,
          saveText: cfg.saveText,
          brand: found,
        };
      }

      const fallbackItem: BrandItem = {
        id: `top_${cfg.match.replace(/\s+/g, '_')}`,
        title: cfg.title,
        category: 'GIFT CARD',
        subCategory: 'GIFT CARD',
        cardType: 'CARD_AND_PIN_NO_SECURED',
        redemptionType: 'Online',
        voucherExpiryInMonths: 12,
        defaultDenomination: 250,
        discountPercentage: parseFloat(cfg.saveText.replace(/[^0-9.]/g, '')) || 5,
        thumbnailUrl: cfg.fallbackThumbnail,
      };

      return {
        id: fallbackItem.id,
        title: cfg.title,
        saveText: cfg.saveText,
        brand: fallbackItem,
      };
    });
  }, [allCatalogBrands, brands]);

  const chunkedTopBrands: any[][] = useMemo(() => {
    const res: any[][] = [];
    for (let i = 0; i < topBrandsList.length; i += searchGridCols) {
      res.push(topBrandsList.slice(i, i + searchGridCols));
    }
    return res;
  }, [topBrandsList, searchGridCols]);

  const chunkedSearchResults: BrandItem[][] = useMemo(() => {
    const res: BrandItem[][] = [];
    for (let i = 0; i < displayedBrands.length; i += searchGridCols) {
      res.push(displayedBrands.slice(i, i + searchGridCols));
    }
    return res;
  }, [displayedBrands, searchGridCols]);

  // Main view: 3-column layout on phone, 5-column layout on tablet/iPad
  const chunkedBrands: BrandItem[][] = [];
  for (let i = 0; i < brands.length; i += gridCols) {
    chunkedBrands.push(brands.slice(i, i + gridCols));
  }

  // Professional category spotlight configurations
  const ZEPTO_SPOTLIGHTS = [
    {
      key: 'travel',
      catKey: 'Travel',
      badgeText: 'TRAVEL & COMMUTE',
      title: 'Travel & Getaways',
      subtitle: 'Flight, hotel & cab vouchers',
      gradientColors: ['#111622', '#0C0E14'] as [string, string],
      borderColor: 'rgba(148, 163, 184, 0.14)',
      ctaText: 'Explore Travel Vouchers',
    },
    {
      key: 'food',
      catKey: 'Beverages',
      badgeText: 'FOOD & DINING',
      title: 'Food Delivery & Dining',
      subtitle: 'Restaurants, cafes & food delivery',
      gradientColors: ['#181313', '#0E0C0C'] as [string, string],
      borderColor: 'rgba(245, 158, 11, 0.14)',
      ctaText: 'Explore Dining Vouchers',
    },
    {
      key: 'fashion',
      catKey: 'Fashion',
      badgeText: 'FASHION & APPAREL',
      title: 'Fashion & Style',
      subtitle: 'Top clothing, footwear & lifestyle brands',
      gradientColors: ['#181116', '#0E0A0D'] as [string, string],
      borderColor: 'rgba(244, 63, 94, 0.14)',
      ctaText: 'Explore Fashion Vouchers',
    },
    {
      key: 'grocery',
      catKey: 'Grocery',
      badgeText: 'GROCERY & ESSENTIALS',
      title: 'Groceries & Marts',
      subtitle: 'Instant groceries & supermarket savings',
      gradientColors: ['#0E1712', '#0A0E0B'] as [string, string],
      borderColor: 'rgba(16, 185, 129, 0.14)',
      ctaText: 'Explore Grocery Vouchers',
    },
    {
      key: 'gaming',
      catKey: 'Gaming',
      badgeText: 'GAMING & DIGITAL',
      title: 'Gaming & Subscriptions',
      subtitle: 'Digital game codes, wallet top-ups & passes',
      gradientColors: ['#15111B', '#0C0A0E'] as [string, string],
      borderColor: 'rgba(168, 85, 247, 0.14)',
      ctaText: 'Explore Gaming Vouchers',
    },
    {
      key: 'onestop',
      catKey: 'One Stop',
      badgeText: 'MEGA STORES & RETAIL',
      title: 'One Stop Mega Stores',
      subtitle: 'Department stores, electronics & multi-brand retail',
      gradientColors: ['#161410', '#0E0C0A'] as [string, string],
      borderColor: 'rgba(234, 179, 8, 0.14)',
      ctaText: 'Explore Mega Store Vouchers',
    },
  ];

  const segmentedBrands = useMemo(() => {
    // Combine full catalog brands and initial featured brands, deduplicating by ID/title
    const brandMap = new Map<string, BrandItem>();
    INITIAL_FEATURED_BRANDS.forEach((b) => brandMap.set(b.id, b));
    (allCatalogBrands.length > 0 ? allCatalogBrands : brands).forEach((b) => {
      const existing = brandMap.get(b.id);
      brandMap.set(b.id, { ...(existing || {}), ...b });
    });
    const pool = Array.from(brandMap.values());

    const findBrands = (
      categoryKeys: string[],
      brandNames: string[],
      strictExcludeWords: string[] = []
    ) => {
      const matched = pool.filter((b) => {
        const bTitle = (b.title || '').toLowerCase();
        const bCats = (
          Array.isArray(b.categories) && b.categories.length > 0
            ? b.categories
            : Array.isArray(b.category)
              ? b.category
              : [b.category || '']
        ).map((c) => String(c).toUpperCase());

        // Strict exclude check to prevent cross-category spam tags
        if (strictExcludeWords.some((ew) => bTitle.includes(ew.toLowerCase()))) {
          return false;
        }

        const catMatch = categoryKeys.some((ck) => bCats.includes(ck.toUpperCase()));
        const titleMatch = brandNames.some((bn) => {
          const lowerBn = bn.toLowerCase();
          return (
            bTitle === lowerBn ||
            bTitle.startsWith(lowerBn) ||
            bTitle.includes(` ${lowerBn}`) ||
            bTitle.includes(`${lowerBn} `)
          );
        });

        return catMatch || titleMatch;
      });

      // Sort by the priority order in brandNames
      matched.sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        const aIdx = brandNames.findIndex((bn) => aTitle.includes(bn.toLowerCase()));
        const bIdx = brandNames.findIndex((bn) => bTitle.includes(bn.toLowerCase()));
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      // Filter distinct brand families so each card has 3 distinct brands
      const unique: BrandItem[] = [];
      const seenFamilies = new Set<string>();
      for (const item of matched) {
        const family = item.title
          .toLowerCase()
          .trim()
          .split(/[\s-]+/)[0]
          .replace(/[^a-z0-9]/g, '');
        if (!seenFamilies.has(family)) {
          seenFamilies.add(family);
          unique.push(item);
        }
      }

      if (unique.length >= 6) {
        return unique.slice(0, 6);
      }

      // If still fewer than 6, fallback from INITIAL_FEATURED_BRANDS
      const fallbackInit = INITIAL_FEATURED_BRANDS.filter((b) => {
        const bTitle = b.title.toLowerCase();
        const bCats = (Array.isArray(b.categories) ? b.categories : [b.category || '']).map((c) =>
          String(c).toUpperCase()
        );
        const matchTitle = brandNames.some((bn) => bTitle.includes(bn.toLowerCase()));
        const matchCat = categoryKeys.some((ck) => bCats.includes(ck.toUpperCase()));
        const notExcluded = !strictExcludeWords.some((ew) => bTitle.includes(ew.toLowerCase()));
        return (
          (matchTitle || matchCat) &&
          notExcluded &&
          !unique.some((u) => u.title.toLowerCase() === bTitle)
        );
      });

      const combined = [...unique, ...fallbackInit];
      if (combined.length >= spotlightCount) {
        return combined.slice(0, spotlightCount);
      }

      // Backfill from pool to guarantee distinct brands showcase in every category box
      const backfill = pool.filter(
        (b) =>
          !combined.some(
            (c) =>
              c.id === b.id ||
              c.title.toLowerCase().trim() === (b.title || '').toLowerCase().trim()
          ) &&
          !strictExcludeWords.some((ew) => (b.title || '').toLowerCase().includes(ew.toLowerCase()))
      );

      return [...combined, ...backfill].slice(0, spotlightCount);
    };

    const result: Record<string, BrandItem[]> = {};

    result['travel'] = findBrands(
      ['TRAVEL_AND_TRANSPORT', 'HOTELS', 'TRAVEL'],
      ['MakeMyTrip', 'Uber', 'EaseMyTrip', 'Yatra', 'ClearTrip', 'Taj', 'MMT Hotel', 'OLA', 'Fab Hotels', 'Thomas Cook', 'Dpauls', 'ITC Hotels', 'Redbus', 'AbhiBus', 'Zoomcar'],
      ['dominos', 'pizza', 'grocery', 'smart', 'supermarket', 'mart', 'zomato', 'swiggy', 'amazon', 'flipkart', 'clothing', 'fashion']
    );

    result['food'] = findBrands(
      ['FOOD', 'BEVERAGES', 'RESTAURANTS', 'FOOD & DINING', 'FOOD_AND_DINING'],
      ['Zomato', 'Swiggy', 'Dominos', 'Starbucks', 'McDonalds', 'KFC', 'Pizza Hut', 'Barbeque Nation', 'Costa Coffee', 'Burger King', 'Subway', 'Chaayos', 'Baskin Robbins'],
      ['makemytrip', 'uber', 'hotel', 'flight', 'travel', 'myntra', 'ajio', 'clothing']
    );

    result['fashion'] = findBrands(
      ['FASHION', 'FOOTWARE', 'ACCESSORIES', 'HAND_BAGS', 'BEAUTY', 'APPAREL'],
      ['Myntra', 'AJIO', 'Nykaa', 'Zara', 'Westside', 'Lifestyle', 'Pantaloons', 'Trends', 'Levi', 'Puma', 'H&M', 'Bata', 'Titan', 'Fastrack', 'Biba'],
      ['pizza', 'burger', 'dominos', 'grocery', 'hotel', 'flight', 'makemytrip', 'supermarket']
    );

    result['grocery'] = findBrands(
      ['GROCERY', 'SUPERMARKET', 'ESSENTIALS'],
      ['Reliance Smart', 'Jio Mart', 'BigBasket', 'Blinkit', 'Instamart', 'Nature Basket', 'Spencer', 'Zepto', 'Dunzo', 'More Retail', 'DMart'],
      ['makemytrip', 'hotel', 'flight', 'uber', 'myntra', 'clothing', 'fashion', 'playstation', 'steam']
    );

    result['gaming'] = findBrands(
      ['GAMING', 'ENTERTAINMENT', 'OTT', 'SOFTWARE'],
      ['Playstation', 'Steam', 'Valorant', 'Xbox', 'Google Play', 'Razer', 'Unipin', 'Roblox', 'Nintendo', 'Apple Store', 'SonyLiv'],
      ['grocery', 'pizza', 'food', 'hotel', 'flight', 'clothing', 'fashion']
    );

    result['onestop'] = findBrands(
      ['ONE_STOP_SHOPS', 'ELECTRONICS', 'FURNISHING', 'RETAIL'],
      ['Amazon', 'Flipkart', 'Croma', 'Reliance Digital', 'IKEA', 'Tata Cliq', 'Vijay Sales', 'Shoppers Stop', 'Home Centre'],
      ['hotel', 'flight', 'uber', 'dominos', 'pizza', 'makemytrip']
    );

    result['featured'] = pool.length >= spotlightCount ? pool.slice(0, spotlightCount) : INITIAL_FEATURED_BRANDS.slice(0, spotlightCount);

    return result;
  }, [allCatalogBrands, brands, spotlightCount]);

  // Zepto discovery feed batches across complete unique catalog:
  const discoveryPool = useMemo(() => {
    const raw = brands.length > 0 ? brands : (allCatalogBrands.length > 0 ? allCatalogBrands : INITIAL_FEATURED_BRANDS);
    const seen = new Set<string>();
    const unique: BrandItem[] = [];
    raw.forEach((b) => {
      const key = (b.title || '').trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        unique.push(b);
      }
    });
    return unique;
  }, [brands, allCatalogBrands]);

  // Helper to slice non-overlapping mixed brand batches for alternating feed without duplicate wrapping
  const getFeedBatch = useCallback((startIndex: number, count: number): BrandItem[] => {
    if (discoveryPool.length === 0 || startIndex >= discoveryPool.length) return [];
    return discoveryPool.slice(startIndex, startIndex + count);
  }, [discoveryPool]);

  const mixedBatch1 = useMemo(() => getFeedBatch(0, batchSize), [getFeedBatch, batchSize]);
  const mixedBatch2 = useMemo(() => getFeedBatch(batchSize, batchSize), [getFeedBatch, batchSize]);
  const mixedBatch3 = useMemo(() => getFeedBatch(batchSize * 2, batchSize), [getFeedBatch, batchSize]);
  const mixedBatch4 = useMemo(() => getFeedBatch(batchSize * 3, batchSize), [getFeedBatch, batchSize]);
  const mixedBatch5 = useMemo(() => getFeedBatch(batchSize * 4, batchSize), [getFeedBatch, batchSize]);
  const mixedBatch6 = useMemo(() => getFeedBatch(batchSize * 5, batchSize), [getFeedBatch, batchSize]);
  const remainingBrands = useMemo(() => {
    return discoveryPool.length > batchSize * 6 ? discoveryPool.slice(batchSize * 6) : [];
  }, [discoveryPool, batchSize]);

  // Render 3-column rows on phone, 5-column rows on tablet/iPad for mixed batches
  const renderGridRows = (items: BrandItem[]) => {
    const rows: BrandItem[][] = [];
    for (let i = 0; i < items.length; i += gridCols) {
      rows.push(items.slice(i, i + gridCols));
    }
    return rows.map((row, rowIdx) => (
      <View
        key={rowIdx}
        style={[
          styles.gridRow,
          isTablet && { gap: Math.round(14 * rScale), marginBottom: Math.round(22 * rScale) },
        ]}
      >
        {row.map((brand) => (
          <TouchableOpacity
            key={brand.id}
            style={styles.brandTileCard}
            activeOpacity={0.85}
            onPress={() => handleSelectBrand(brand)}
          >
            <View
              style={[
                styles.tileImageContainer,
                isTablet && { borderRadius: Math.round(20 * rScale), marginBottom: Math.round(9 * rScale) },
              ]}
            >
              {renderBrandLogo(brand)}
            </View>
            <Text
              style={[
                styles.tileTitle,
                isTablet && { fontSize: Math.round(13.5 * rScale), marginBottom: Math.round(3 * rScale) },
              ]}
              numberOfLines={1}
            >
              {brand.title}
            </Text>
            <Text
              style={[
                styles.tileRedeemText,
                isTablet && { fontSize: Math.round(10.5 * rScale), lineHeight: Math.round(14 * rScale) },
              ]}
              numberOfLines={2}
            >
              Redeem Against CI Points
            </Text>
            <Text
              style={[
                styles.tileRedeemText,
                { marginTop: 2, color: '#64748B', fontWeight: '600' },
                isTablet && { fontSize: Math.round(10 * rScale), lineHeight: Math.round(13 * rScale) },
              ]}
              numberOfLines={1}
            >
              {brand.voucherExpiryInMonths && brand.voucherExpiryInMonths > 0
                ? `Valid ${formatBrandValidity(brand.voucherExpiryInMonths)}`
                : 'Never Expires'}
            </Text>
          </TouchableOpacity>
        ))}
        {Array.from({ length: Math.max(0, gridCols - row.length) }).map((_, emptyIdx) => (
          <View key={`empty_${emptyIdx}`} style={styles.emptyTilePlaceholder} />
        ))}
      </View>
    ));
  };

  // Render professional spotlight card for a specific category (6 brands on phone, 10 brands in 2x5 on tablet)
  const renderSpotlightCard = (spotlight: typeof ZEPTO_SPOTLIGHTS[0]) => {
    const items = (segmentedBrands[spotlight.key] || []).slice(0, spotlightCount);
    if (items.length === 0) return null;

    // Chunk into gridCols rows (2 rows of 3 on phone, 2 rows of 5 on tablet)
    const rows: BrandItem[][] = [];
    for (let i = 0; i < items.length; i += gridCols) {
      rows.push(items.slice(i, i + gridCols));
    }

    return (
      <LinearGradient
        key={spotlight.key}
        colors={spotlight.gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.zeptoSpotlightCard,
          { borderColor: spotlight.borderColor },
          isTablet && {
            borderRadius: Math.round(20 * rScale),
            padding: Math.round(16 * rScale),
            marginBottom: Math.round(24 * rScale),
          },
        ]}
      >
        <View style={[styles.zeptoSpotlightHeader, isTablet && { marginBottom: Math.round(14 * rScale) }]}>
          <View style={styles.zeptoSpotlightTitleWrap}>
            <View
              style={[
                styles.zeptoSpotlightBadge,
                isTablet && {
                  paddingHorizontal: Math.round(8 * rScale),
                  paddingVertical: Math.round(3 * rScale),
                  borderRadius: Math.round(6 * rScale),
                  marginBottom: Math.round(6 * rScale),
                },
              ]}
            >
              <Text style={[styles.zeptoSpotlightBadgeText, isTablet && { fontSize: Math.round(9.5 * rScale) }]}>
                {spotlight.badgeText}
              </Text>
            </View>
            <Text style={[styles.zeptoSpotlightTitle, isTablet && { fontSize: Math.round(16.5 * rScale), marginBottom: Math.round(3 * rScale) }]}>
              {spotlight.title}
            </Text>
            <Text style={[styles.zeptoSpotlightSubtitle, isTablet && { fontSize: Math.round(11.5 * rScale) }]}>
              {spotlight.subtitle}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.zeptoSeeAllBtn,
              isTablet && {
                paddingHorizontal: Math.round(10 * rScale),
                paddingVertical: Math.round(5 * rScale),
                borderRadius: Math.round(10 * rScale),
              },
            ]}
            onPress={() => setActiveCategory(spotlight.catKey)}
            activeOpacity={0.7}
          >
            <Text style={[styles.zeptoSeeAllText, isTablet && { fontSize: Math.round(11.5 * rScale) }]}>See All</Text>
            <CikkaIcon name="ChevronRight" size={isTablet ? Math.round(13 * rScale) : 13} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {rows.map((row, rowIdx) => (
          <View
            key={rowIdx}
            style={[
              styles.zeptoGridRow,
              isTablet && { gap: Math.round(14 * rScale), marginBottom: Math.round(12 * rScale) },
              rowIdx < rows.length - 1 && { marginBottom: isTablet ? Math.round(16 * rScale) : 14 },
            ]}
          >
            {row.map((brand) => (
              <TouchableOpacity
                key={brand.id}
                style={styles.brandTileCard}
                activeOpacity={0.85}
                onPress={() => handleSelectBrand(brand)}
              >
                <View
                  style={[
                    styles.tileImageContainer,
                    isTablet && { borderRadius: Math.round(20 * rScale), marginBottom: Math.round(9 * rScale) },
                  ]}
                >
                  {renderBrandLogo(brand)}
                </View>
                <Text
                  style={[
                    styles.tileTitle,
                    isTablet && { fontSize: Math.round(13.5 * rScale), marginBottom: Math.round(3 * rScale) },
                  ]}
                  numberOfLines={1}
                >
                  {brand.title}
                </Text>
                <Text
                  style={[
                    styles.tileRedeemText,
                    isTablet && { fontSize: Math.round(10.5 * rScale), lineHeight: Math.round(14 * rScale) },
                  ]}
                  numberOfLines={2}
                >
                  Redeem Against CI Points
                </Text>
                <Text
                  style={[
                    styles.tileRedeemText,
                    { marginTop: 2, color: '#64748B', fontWeight: '600' },
                    isTablet && { fontSize: Math.round(10 * rScale), lineHeight: Math.round(13 * rScale) },
                  ]}
                  numberOfLines={1}
                >
                  {brand.voucherExpiryInMonths && brand.voucherExpiryInMonths > 0
                    ? `Valid ${formatBrandValidity(brand.voucherExpiryInMonths)}`
                    : 'Never Expires'}
                </Text>
              </TouchableOpacity>
            ))}
            {Array.from({ length: Math.max(0, gridCols - row.length) }).map((_, emptyIdx) => (
              <View key={`empty_${emptyIdx}`} style={styles.emptyTilePlaceholder} />
            ))}
          </View>
        ))}

        <TouchableOpacity
          style={[
            styles.zeptoExploreMoreBtn,
            isTablet && {
              paddingVertical: Math.round(11 * rScale),
              paddingHorizontal: Math.round(16 * rScale),
              borderRadius: Math.round(12 * rScale),
            },
          ]}
          onPress={() => setActiveCategory(spotlight.catKey)}
          activeOpacity={0.8}
        >
          <Text style={[styles.zeptoExploreMoreBtnText, isTablet && { fontSize: Math.round(12.5 * rScale) }]}>
            {spotlight.ctaText}
          </Text>
          <CikkaIcon name="ArrowRight" size={isTablet ? Math.round(14 * rScale) : 14} color="#CBD5E1" />
        </TouchableOpacity>
      </LinearGradient>
    );
  };

  /**
   * Renders the frosted sky-blue glassmorphism bottom sheet for "How to redeem"
   * and "Terms and conditions", matching the translucent swipe button aesthetic.
   */
  const renderInfoBottomSheet = (brandForInfo: BrandItem | null) => {
    if (infoModalType === 'none') return null;
    const items =
      infoModalType === 'redeem'
        ? getBrandRedeemInstructions(brandForInfo)
        : getBrandTerms(brandForInfo);

    return (
      <View style={styles.nestedSheetOverlay}>
        <CikkaBlurBackdrop
          opacityAnim={infoFadeAnim}
          isClosing={isClosingInfo}
          onPress={closeInfoModal}
          blurIntensity={18}
          blurRadius={7}
          darkness="rgba(6, 28, 56, 0.62)"
          inModal={true}
        />
        <Animated.View style={[styles.slidingSheetWrapper, { transform: [{ translateY: infoSlideAnim }] }]}>
          <View style={[styles.infoSheetCard, { paddingBottom: infoBottomPadding + 8 }]}>
            <BlurView
              intensity={46}
              tint="dark"
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            <LinearGradient
              colors={[
                'rgba(18, 68, 124, 0.68)',
                'rgba(12, 48, 94, 0.78)',
                'rgba(8, 32, 68, 0.86)',
              ]}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            <View style={styles.infoPillHandle} />
            <View style={styles.infoSheetHeader}>
              <Text style={styles.infoSheetTitle}>
                {infoModalType === 'redeem' ? 'How to redeem' : 'Terms and conditions'}
              </Text>
              <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(34)}
                style={styles.infoCloseBtn}
                onPress={closeInfoModal}
                activeOpacity={0.75}
              >
                <CikkaIcon name="X" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={[styles.infoListScroll, { maxHeight: Math.round(winHeight * 0.58) }]}
              contentContainerStyle={[
                styles.infoListContent,
                { paddingBottom: Math.max(infoBottomPadding + 28, 40) },
              ]}
              showsVerticalScrollIndicator={false}
            >
              {items.map((item, index) => (
                <View key={index} style={styles.infoStepRow}>
                  <View style={styles.stepNumberBadge}>
                    <Text style={styles.stepNumberBadgeText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.stepContentText}>{item}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    );
  };

  const isAnyPopupOpen = confirmModalVisible || infoModalType !== 'none' || showHelpSupport;
  const topHeroPad = isCompactPhone
    ? Math.max(insets.top + 6, Platform.OS === 'web' ? 14 : 22)
    : Math.max(insets.top + 8, isTablet ? 36 : 44);
  const bottomDockPad = navMetrics.reservedBottomSpace + (isCompactPhone ? 8 : 14);
  const usableVerticalSpace = Math.max(
    360,
    winHeight - topHeroPad - bottomDockPad
  );
  const nonStageChrome = isTablet ? 198 : isCompactPhone ? 154 : 172;
  const stagePool = Math.max(240, usableVerticalSpace - nonStageChrome);
  const heroStageHeight = isTablet
    ? Math.min(390, Math.round(stagePool * 0.38))
    : Math.min(220, Math.round(stagePool * 0.37));
  const carouselContainerHeight = Math.max(210, stagePool - heroStageHeight);

  const isLiveSearching = searchTerm.trim().length > 0;

  const allBrandsWheelItems = useMemo<CircularGalleryItem[]>(() => {
    const pool = allCatalogBrands.length > 0 ? allCatalogBrands : INITIAL_FEATURED_BRANDS;
    const seen = new Set<string>();
    const unique: BrandItem[] = [];
    for (const b of pool) {
      const k = (b.id || b.title || '').toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        unique.push(b);
      }
    }
    return unique.map((b) => ({
      id: b.id,
      image: resolveApiImageUrl(b.thumbnailUrl || b.iconImageUrl || b.logoUrl) || '',
      text: b.title,
      subtitle:
        b.discountPercentage && b.discountPercentage > 0
          ? `Save ${b.discountPercentage}% · CI Pts`
          : 'Redeem with CI Points',
      cardMode: 'brand',
      description:
        b.discountPercentage && b.discountPercentage > 0
          ? `Up to ${b.discountPercentage}% off · Redeem Against CI Points`
          : 'Redeem Against CI Points',
      alt: b.title,
    }));
  }, [allCatalogBrands]);

  const searchSpinResolution = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) {
      return {
        items: circularGalleryItems,
        targetIndex: -1,
        matchCount: 0,
        matchedLabel: '',
      };
    }

    const matchedItems: CircularGalleryItem[] = displayedBrands.map((b) => ({
      id: b.id,
      image: resolveApiImageUrl(b.thumbnailUrl || b.iconImageUrl || b.logoUrl) || '',
      text: b.title,
      subtitle:
        b.discountPercentage && b.discountPercentage > 0
          ? `Save ${b.discountPercentage}% · CI Pts`
          : 'Redeem with CI Points',
      cardMode: 'brand',
      description:
        b.discountPercentage && b.discountPercentage > 0
          ? `Up to ${b.discountPercentage}% off · Redeem Against CI Points`
          : 'Redeem Against CI Points',
      alt: b.title,
    }));

    return {
      items: matchedItems,
      targetIndex: matchedItems.length > 0 ? 0 : -1,
      matchCount: matchedItems.length,
      matchedLabel: matchedItems[0]?.text || '',
    };
  }, [searchTerm, circularGalleryItems, displayedBrands]);

  const effectiveCarouselItems = isLiveSearching
    ? searchSpinResolution.items
    : circularGalleryItems;

  const activeCarouselItem =
    effectiveCarouselItems.length > 0
      ? effectiveCarouselItems[activeGalleryIndex % effectiveCarouselItems.length]
      : null;

  const availablePointsFormatted = Math.max(0, Math.round(availableCiPoints)).toLocaleString('en-IN');
  const approxRupeesFormatted = Math.max(
    0,
    Math.round(availableCiPoints / CI_POINTS_PER_RUPEE)
  ).toLocaleString('en-IN');

  const floatYPrimary = floatAnimA.interpolate({
    inputRange: [0, 1],
    outputRange: [-7, 7],
  });
  const floatYSecondary = floatAnimB.interpolate({
    inputRange: [0, 1],
    outputRange: [7, -7],
  });
  const floatXPrimary = floatAnimA.interpolate({
    inputRange: [0, 1],
    outputRange: [-3, 3],
  });
  const floatXSecondary = floatAnimB.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -3],
  });
  const floatRotateBurger = floatAnimA.interpolate({
    inputRange: [0, 1],
    outputRange: ['-11deg', '-5deg'],
  });
  const floatRotatePlane = floatAnimB.interpolate({
    inputRange: [0, 1],
    outputRange: ['-3deg', '3deg'],
  });
  const floatRotateBag = floatAnimB.interpolate({
    inputRange: [0, 1],
    outputRange: ['3deg', '9deg'],
  });
  const floatRotateController = floatAnimA.interpolate({
    inputRange: [0, 1],
    outputRange: ['-23deg', '-17deg'],
  });

  const handleSelectCategoryShortcut = useCallback(
    (catName: string) => {
      setActiveCategory(catName);
      if (searchTerm) {
        setSearchTerm('');
      }
      resetNavScroll();
    },
    [searchTerm, resetNavScroll]
  );

  const handlePrimaryCtaPress = useCallback(() => {
    if (activeCarouselItem?.cardMode === 'category' && activeCarouselItem.catKey) {
      handleSelectCategoryShortcut(activeCarouselItem.catKey);
      return;
    }
    const safeIdx =
      effectiveCarouselItems.length > 0 ? activeGalleryIndex % effectiveCarouselItems.length : 0;
    const activeId = activeCarouselItem?.id;
    const pool = [...allCatalogBrands, ...realCouponSource, ...INITIAL_FEATURED_BRANDS];
    const found =
      (activeId && pool.find((b) => b.id === activeId)) ||
      realCouponSource[safeIdx];
    if (found) {
      handleSelectBrand(found);
    }
  }, [
    activeCarouselItem,
    handleSelectCategoryShortcut,
    effectiveCarouselItems.length,
    activeGalleryIndex,
    allCatalogBrands,
    realCouponSource,
  ]);

  const maxVisibleDots = Math.min(effectiveCarouselItems.length, 8);
  const activeDotIdx =
    effectiveCarouselItems.length > 0
      ? Math.min(
        maxVisibleDots - 1,
        Math.floor(
          ((activeGalleryIndex % effectiveCarouselItems.length) /
            Math.max(1, effectiveCarouselItems.length)) *
          maxVisibleDots
        )
      )
      : 0;

  const heroSearchHeight = isTablet
    ? Math.round(52 * Math.min(1.28, rScale))
    : isCompactPhone
      ? 42
      : 48;
  const heroSearchIconSize = isTablet
    ? Math.round(40 * Math.min(1.22, rScale))
    : isCompactPhone
      ? 32
      : 38;
  const heroSearchPad = Math.max(4, Math.round((heroSearchHeight - heroSearchIconSize) / 2));
  const heroSearchCollapsedWidth = isTablet
    ? Math.round(230 * rScale)
    : isCompactPhone
      ? 176
      : 224;
  const heroSearchExpandedWidth = isTablet
    ? Math.max(heroSearchCollapsedWidth + 120, Math.min(winWidth - Math.round(48 * rScale), Math.round(460 * rScale)))
    : Math.max(heroSearchCollapsedWidth + 80, Math.min(winWidth - 32, 368));
  const heroSearchInset = (heroSearchExpandedWidth - heroSearchCollapsedWidth) / 2;
  const heroSearchBarSpan = Math.max(1, heroSearchExpandedWidth - heroSearchHeight + 2);
  const heroSearchBarMinScale = Math.max(
    0.01,
    (heroSearchCollapsedWidth - heroSearchHeight + 2) / heroSearchBarSpan
  );
  const heroSearchShadowMinScale = Math.max(0.01, heroSearchCollapsedWidth / heroSearchExpandedWidth);

  const heroPillLeftCapStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: heroSearchInset * (1 - heroSearchProgress.value) }],
  }));
  const heroPillRightCapStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -heroSearchInset * (1 - heroSearchProgress.value) }],
  }));
  const heroPillCenterBarStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scaleX: interpolate(
          heroSearchProgress.value,
          [0, 1],
          [heroSearchBarMinScale, 1],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));
  const heroPillShadowStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scaleX: interpolate(
          heroSearchProgress.value,
          [0, 1],
          [heroSearchShadowMinScale, 1],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));
  const heroPillLeadStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: heroSearchInset * (1 - heroSearchProgress.value) }],
  }));
  const heroPillClearStyle = useAnimatedStyle(() => {
    const o = interpolate(heroSearchProgress.value, [0.35, 1], [0, 1], Extrapolation.CLAMP);
    const s = interpolate(heroSearchProgress.value, [0.35, 1], [0.72, 1], Extrapolation.CLAMP);
    return {
      opacity: o,
      transform: [{ translateX: -heroSearchInset * (1 - heroSearchProgress.value) }, { scale: s }],
    };
  });

  return (
    <View style={headlessDetailOnly ? undefined : styles.container}>
      {!headlessDetailOnly && (
        <>
      {/* Content Container: Seamless Full-Bleed Sky-Blue Page */}
      <View style={styles.contentContainer}>
        {/* Main Feed (Locked full-screen height so vertical swipe never shifts the viewport) */}
        <ScrollView
          ref={gridScrollRef}
          style={[styles.mainFeedWrap, { overflow: 'hidden' }]}
          contentContainerStyle={{
            height: winHeight,
            paddingTop: topHeroPad,
            paddingBottom: bottomDockPad,
            justifyContent: 'space-between',
          }}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. Expandable Pill Search Bar (GPU-composited UI-thread capsule expansion) */}
          <View
            style={[
              styles.whiteGreetingPillOuter,
              { paddingHorizontal: isTablet ? Math.round(24 * rScale) : 16 },
            ]}
          >
            <View
              style={[
                styles.whiteSearchOnlyPill,
                {
                  width: heroSearchExpandedWidth,
                  height: heroSearchHeight,
                },
              ]}
            >
              {/* Soft ambient shadow layer (scaled on GPU, zero seam lines) */}
              <Reanimated.View
                pointerEvents="none"
                collapsable={false}
                renderToHardwareTextureAndroid
                style={[
                  {
                    position: 'absolute',
                    left: 4,
                    right: 4,
                    top: 5,
                    height: heroSearchHeight - 4,
                    borderRadius: heroSearchHeight / 2,
                    backgroundColor: 'rgba(10, 75, 156, 0.12)',
                  },
                  heroPillShadowStyle,
                ]}
              />

              {/* Seamless 3-piece capsule background: left cap + scaled center + right cap */}
              <Reanimated.View
                pointerEvents="none"
                collapsable={false}
                renderToHardwareTextureAndroid
                style={[
                  {
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: heroSearchHeight,
                    height: heroSearchHeight,
                    borderRadius: heroSearchHeight / 2,
                    backgroundColor: '#FFFFFF',
                  },
                  heroPillLeftCapStyle,
                ]}
              />
              <Reanimated.View
                pointerEvents="none"
                collapsable={false}
                renderToHardwareTextureAndroid
                style={[
                  {
                    position: 'absolute',
                    right: 0,
                    top: 0,
                    width: heroSearchHeight,
                    height: heroSearchHeight,
                    borderRadius: heroSearchHeight / 2,
                    backgroundColor: '#FFFFFF',
                  },
                  heroPillRightCapStyle,
                ]}
              />
              <Reanimated.View
                pointerEvents="none"
                collapsable={false}
                renderToHardwareTextureAndroid
                style={[
                  {
                    position: 'absolute',
                    left: heroSearchHeight / 2 - 1,
                    right: heroSearchHeight / 2 - 1,
                    top: 0,
                    height: heroSearchHeight,
                    backgroundColor: '#FFFFFF',
                  },
                  heroPillCenterBarStyle,
                ]}
              />

              {/* Foreground content row (fixed layout, pure GPU transforms) */}
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingLeft: heroSearchPad,
                  paddingRight: isTablet ? 16 : 12,
                }}
              >
                <Reanimated.View style={heroPillLeadStyle}>
                  <TouchableOpacity hitSlop={hitSlopFor(38)}
                    activeOpacity={0.78}
                    onPress={() => {
                      expandHeroSearch();
                      searchInputRef.current?.focus();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Search"
                    style={[
                      styles.whiteSearchIconCircle,
                      {
                        width: heroSearchIconSize,
                        height: heroSearchIconSize,
                        borderRadius: heroSearchIconSize / 2,
                      },
                    ]}
                  >
                    <CikkaIcon
                      name="Search"
                      size={isTablet ? Math.round(16 * Math.min(1.2, rScale)) : isCompactPhone ? 14 : 16}
                      color="#2B8AE8"
                    />
                  </TouchableOpacity>
                </Reanimated.View>

                <Reanimated.View style={[{ flex: 1, minWidth: 0, height: '100%', marginLeft: 10 }, heroPillLeadStyle]}>
                  <TextInput
                    ref={searchInputRef}
                    style={[
                      styles.whiteSearchOnlyInput,
                      isTablet && { fontSize: Math.round(16 * Math.min(1.2, rScale)) },
                      isCompactPhone && { fontSize: 13.5 },
                    ]}
                    value={searchTerm}
                    placeholder="Search"
                    placeholderTextColor="#64748B"
                    cursorColor="#2B8AE8"
                    selectionColor="rgba(43, 138, 232, 0.25)"
                    onFocus={expandHeroSearch}
                    onChangeText={(text) => {
                      setSearchTerm(text);
                    }}
                    onBlur={() => {
                      if (!searchTerm.trim()) {
                        collapseHeroSearch();
                      }
                    }}
                    returnKeyType="search"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onSubmitEditing={() => {
                      if (searchTerm.trim()) {
                        saveRecentSearch(searchTerm.trim());
                      }
                    }}
                  />
                </Reanimated.View>

                <Reanimated.View
                  collapsable={false}
                  style={[{ marginLeft: 6 }, heroPillClearStyle]}
                >
                  <TouchableOpacity accessibilityLabel="Clear search"
                    onPress={() => {
                      if (searchTerm.length > 0) {
                        setSearchTerm('');
                        setActiveGalleryIndex(0);
                        searchInputRef.current?.focus();
                      } else if (heroExpandedRef.current) {
                        collapseHeroSearch();
                      } else {
                        expandHeroSearch();
                        searchInputRef.current?.focus();
                      }
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    activeOpacity={0.7}
                    style={styles.whiteSearchClearBtn}
                  >
                    <CikkaIcon name="X" size={12} color="#475569" />
                  </TouchableOpacity>
                </Reanimated.View>
              </View>
            </View>
          </View>

          {/* 2. Sky-Blue Hero Showcase with Floating 3D Icons & Available CI Points */}
          <View style={[styles.heroShowcaseStage, { height: heroStageHeight }]}>
            {/* Top-Left: Floating 3D Burger */}
            <Animated.View
              style={[
                styles.floatAssetBurger,
                {
                  width: Math.round(118 * floatScale),
                  height: Math.round(110 * floatScale),
                  left: isTablet ? Math.round(winWidth * 0.03) : -12,
                  top: Math.round(-12 * floatScale),
                },
                { transform: [{ translateX: floatXPrimary }, { translateY: floatYPrimary }, { rotate: floatRotateBurger }] },
              ]}
            >
              <TouchableOpacity accessibilityLabel="Browse Dining coupons"
                activeOpacity={0.88}
                onPress={() => handleSelectCategoryShortcut('Dining')}
                style={StyleSheet.absoluteFillObject}
              >
                <ExpoImage source={FLOAT_BURGER_IMG} style={StyleSheet.absoluteFillObject} contentFit="contain" />
              </TouchableOpacity>
            </Animated.View>

            {/* Top-Right: Floating 3D Airplane */}
            <Animated.View
              style={[
                styles.floatAssetAirplane,
                {
                  width: Math.round(196 * floatScale),
                  height: Math.round(128 * floatScale),
                  right: isTablet ? Math.round(-10) : -32,
                  top: Math.round(-16 * floatScale),
                },
                { transform: [{ translateX: floatXSecondary }, { translateY: floatYSecondary }, { rotate: floatRotatePlane }] },
              ]}
            >
              <TouchableOpacity accessibilityLabel="Browse Travel coupons"
                activeOpacity={0.88}
                onPress={() => handleSelectCategoryShortcut('Travel')}
                style={StyleSheet.absoluteFillObject}
              >
                <ExpoImage source={FLOAT_AIRPLANE_IMG} style={StyleSheet.absoluteFillObject} contentFit="contain" />
              </TouchableOpacity>
            </Animated.View>

            {/* Bottom-Left: Floating 3D Travel Bag */}
            <Animated.View
              style={[
                styles.floatAssetTravelBag,
                {
                  width: Math.round(122 * floatScale),
                  height: Math.round(142 * floatScale),
                  left: isTablet ? Math.round(winWidth * 0.03) : -12,
                  bottom: Math.round(-46 * floatScale),
                },
                { transform: [{ translateX: floatXPrimary }, { translateY: floatYSecondary }, { rotate: floatRotateBag }] },
              ]}
            >
              <TouchableOpacity accessibilityLabel="Browse Fashion coupons"
                activeOpacity={0.88}
                onPress={() => handleSelectCategoryShortcut('Fashion')}
                style={StyleSheet.absoluteFillObject}
              >
                <ExpoImage source={FLOAT_TRAVEL_BAG_IMG} style={StyleSheet.absoluteFillObject} contentFit="contain" />
              </TouchableOpacity>
            </Animated.View>

            {/* Bottom-Right: Floating 3D Gaming Controller */}
            <Animated.View
              style={[
                styles.floatAssetController,
                {
                  width: Math.round(128 * floatScale),
                  height: Math.round(112 * floatScale),
                  right: isTablet ? Math.round(winWidth * 0.02) : -16,
                  bottom: Math.round(-38 * floatScale),
                },
                { transform: [{ translateX: floatXSecondary }, { translateY: floatYPrimary }, { rotate: floatRotateController }] },
              ]}
            >
              <TouchableOpacity accessibilityLabel="Browse Gaming coupons"
                activeOpacity={0.88}
                onPress={() => handleSelectCategoryShortcut('Gaming')}
                style={StyleSheet.absoluteFillObject}
              >
                <ExpoImage source={FLOAT_CONTROLLER_IMG} style={StyleSheet.absoluteFillObject} contentFit="contain" />
              </TouchableOpacity>
            </Animated.View>

            {/* Center Points Hero matching Reference Screenshot */}
            <View style={styles.heroCenterStats} pointerEvents="none">
              <Text style={[styles.heroPointsCaption, isTablet && { fontSize: Math.round(14 * Math.min(1.25, rScale)) }, isCompactPhone && { fontSize: 12 }]}>
                Available CI Points
              </Text>
              {(() => {
                const len = availablePointsFormatted.length;
                const baseFontSize = isTablet
                  ? Math.round((len >= 10 ? 54 : len >= 8 ? 62 : 72) * Math.min(1.32, rScale))
                  : isCompactPhone
                    ? (len >= 10 ? 40 : len >= 8 ? 46 : 52)
                    : (len >= 10 ? 46 : len >= 8 ? 54 : 66);
                const computedLineHeight = Math.round(baseFontSize * 1.16);
                return (
                  <Text
                    style={[
                      styles.heroPointsBigValue,
                      {
                        fontSize: baseFontSize,
                        lineHeight: computedLineHeight,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {availablePointsFormatted}
                  </Text>
                );
              })()}
            </View>
          </View>

          {/* Fixed-height status/breadcrumb slot so Categories & Category Coupons stay at the exact same vertical level */}
          <View style={styles.categoryBreadcrumbRow}>
            {isLiveSearching ? (
              <TouchableOpacity
                style={styles.categoryBreadcrumbChip}
                activeOpacity={0.8}
                onPress={() => {
                  setSearchTerm('');
                  setActiveGalleryIndex(0);
                }}
              >
                <Text style={styles.categoryBreadcrumbText}>
                  {searchSpinResolution.matchCount > 0
                    ? isSearchRelatedFallback
                      ? `Related to "${searchTerm.trim()}" · ${searchSpinResolution.matchCount} ${searchSpinResolution.matchCount === 1 ? 'brand' : 'brands'}`
                      : `${searchSpinResolution.matchCount} ${searchSpinResolution.matchCount === 1 ? 'match' : 'matches'} · "${searchSpinResolution.matchedLabel}"`
                    : `No match for "${searchTerm.trim()}"`}
                </Text>
                <CikkaIcon name="X" size={13} color="#FFFFFF" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.categoryBreadcrumbChip}
                activeOpacity={0.8}
                onPress={() => onNavigate?.('all-categories')}
              >
                <Text
                  style={[
                    styles.categoryBreadcrumbText,
                    isTablet && { fontSize: Math.round(13.5 * Math.min(1.25, rScale)) },
                  ]}
                >
                  521 Brands  •  All Brands
                </Text>
                <CikkaIcon name="ChevronRight" size={isTablet ? 16 : 14} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>

          {/* 3. Tilted Glassmorphic 3D Arc Carousel: Categories Mode -> Category Products/Brands Mode / Search Results */}
          {!isLiveSearching && !isCategoryBrowseMode && loading && brands.length === 0 ? (
            <View style={[styles.carouselFallbackWrap, { height: carouselContainerHeight }]}>
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          ) : effectiveCarouselItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <CikkaIcon name={isLiveSearching ? 'Search' : 'Gift'} size={40} color="#FFFFFF" />
              <Text style={styles.emptyText}>
                {isLiveSearching
                  ? `No coupons or categories found for "${searchTerm.trim()}"`
                  : `No brands found in ${activeCategory}`}
              </Text>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={() => {
                  if (isLiveSearching) {
                    setSearchTerm('');
                    setActiveGalleryIndex(0);
                  } else {
                    handleSelectCategoryShortcut('All Categories');
                  }
                }}
              >
                <Text style={styles.resetBtnText}>
                  {isLiveSearching ? 'Clear Search' : 'Back to Categories'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ width: '100%', alignItems: 'center', zIndex: 10 }}>
              <CircularGallery
                items={effectiveCarouselItems}
                isActive={isActive}
                bend={5.6}
                gap={-0.07}
                textColor="#ffffff"
                borderRadius={0.05}
                scrollEase={0.08}
                containerHeight={carouselContainerHeight}
                resetKey={`${activeCategory}::${isLiveSearching ? searchTerm.trim().toLowerCase() : ''}`}
                jumpRequest={galleryJumpRequest}
                onActiveChange={handleCarouselActiveChange}
                onItemClick={(item, index) => {
                  if (item.cardMode === 'category' && item.catKey) {
                    handleSelectCategoryShortcut(item.catKey);
                    return;
                  }
                  const pool = [...allCatalogBrands, ...realCouponSource, ...INITIAL_FEATURED_BRANDS];
                  const found =
                    (item.id && pool.find((b) => b.id === item.id)) ||
                    displayedBrands[index] ||
                    realCouponSource[index];
                  if (found) handleSelectBrand(found);
                }}
              />

              {/* Pagination Dots matching Image 2 */}
              {maxVisibleDots > 1 && (
                <View style={styles.paginationDotsRow}>
                  {Array.from({ length: maxVisibleDots }).map((_, dotIdx) => {
                    const isActiveDot = dotIdx === activeDotIdx;
                    return (
                      <TouchableOpacity accessibilityLabel="Go to slide"
                        key={`dot_${dotIdx}`}
                        activeOpacity={0.8}
                        onPress={() => handlePaginationDotPress(dotIdx)}
                        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                      >
                        <View
                          style={[
                            styles.paginationDot,
                            isActiveDot && styles.paginationDotActive,
                          ]}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Primary Pill CTA Button matching Image 2 */}
              {activeCarouselItem && (
                <TouchableOpacity
                  style={[
                    styles.primaryCtaPillBtn,
                    isTablet && {
                      paddingLeft: Math.round(20 * Math.min(1.25, rScale)),
                      paddingRight: Math.round(14 * Math.min(1.25, rScale)),
                      paddingVertical: Math.round(10 * Math.min(1.25, rScale)),
                      gap: 10,
                    },
                  ]}
                  activeOpacity={0.88}
                  onPress={handlePrimaryCtaPress}
                >
                  <Text
                    style={[
                      styles.primaryCtaPillText,
                      isTablet && {
                        fontSize: Math.round(14 * Math.min(1.25, rScale)),
                        maxWidth: 280,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {activeCarouselItem.cardMode === 'category'
                      ? `Explore ${activeCarouselItem.text || 'category'}`
                      : `Redeem ${activeCarouselItem.text || 'voucher'}`}
                  </Text>
                  <View
                    style={[
                      styles.primaryCtaArrowBox,
                      isTablet && {
                        width: Math.round(21 * Math.min(1.2, rScale)),
                        height: Math.round(21 * Math.min(1.2, rScale)),
                      },
                    ]}
                  >
                    <CikkaIcon name="ArrowRight" size={isTablet ? 13 : 11} color="#0A4BFF" />
                  </View>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>
      </View>
        </>
      )}

      {/* ========================================================================= */}
      {/* 4. BRAND VOUCHER DETAIL MODAL — Ticket / Boarding Pass Design            */}
      {/* ========================================================================= */}
      <Modal
        visible={!!selectedBrand && !generatedVoucher}
        animationType="none"
        transparent={false}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={closeDetailModal}
      >
        {selectedBrand && (() => {
          const ticketHeroUri = resolveApiImageUrl(
            selectedBrand.thumbnailUrl || selectedBrand.iconImageUrl || selectedBrand.logoUrl
          );
          // Pure 2D horizontal card flip (scaleX + subtle scaleY) keeps z = 0 on iOS CoreAnimation,
          // preventing 3D Z-plane intersection/clipping with the LinearGradient backdrop & header.
          const frontScaleX = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.5, 0, 0.5, 1],
            outputRange: [0.02, 0.02, 1, 0.02, 0.02],
          });
          const backScaleX = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.5, 0, 0.5, 1],
            outputRange: [1, 0.02, 0.02, 0.02, 1],
          });
          const flipLiftScale = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.5, 0, 0.5, 1],
            outputRange: [1, 0.96, 1, 0.96, 1],
          });
          const frontOpacity = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.501, -0.499, 0, 0.499, 0.501, 1],
            outputRange: [0, 0, 1, 1, 1, 0, 0],
          });
          const backOpacity = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.501, -0.499, 0, 0.499, 0.501, 1],
            outputRange: [1, 1, 0, 0, 0, 1, 1],
          });
          const activeBackSide = ticketBackSide === 'terms' ? 'terms' : 'redeem';
          const backItems =
            activeBackSide === 'terms'
              ? getBrandTerms(selectedBrand)
              : getBrandRedeemInstructions(selectedBrand);
          return (
            <View style={styles.detailScreenContainer}>
              <LinearGradient
                colors={['#33A1EE', '#6FBDF5', '#B2D9FA', '#62B2ED', '#39A0ED']}
                locations={[0, 0.16, 0.36, 0.76, 1]}
                style={StyleSheet.absoluteFillObject}
                pointerEvents="none"
              />

              {/* Header over Sky Blue */}
              <View style={[styles.detailHeader, { paddingTop: Math.max(insets.top + 6, 36) }]}>
                <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(38)}
                  style={styles.detailCircleBtn}
                  onPress={() => (ticketBackSide !== 'none' ? flipTicketBack() : closeDetailModal())}
                  activeOpacity={0.8}
                >
                  <CikkaIcon name="ChevronLeft" size={20} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={styles.detailHeaderTitle} numberOfLines={1}>
                  {selectedBrand.title}
                </Text>

                {/* Sharing only after redemption; spacer keeps title centred. */}
                <View style={{ width: 38, height: 38 }} />
              </View>

              <View
                style={[
                  styles.detailScrollContent,
                  {
                    flex: 1,
                    justifyContent: 'center',
                    paddingTop: 4,
                    paddingBottom: Math.max(insets.bottom + 86, 102),
                  },
                  confirmModalVisible && {
                    opacity: 0.18,
                    ...(Platform.OS === 'web' ? ({ filter: 'blur(8px)', WebkitFilter: 'blur(8px)' } as any) : {}),
                  },
                ]}
              >
                {/* 3D Flippable White Perforated Ticket Card */}
                <View style={styles.ticketFlipStage}>
                  <Animated.View
                    pointerEvents={ticketBackSide === 'none' ? 'auto' : 'none'}
                    style={[
                      styles.ticketCardShell,
                      {
                        opacity: frontOpacity,
                        transform: [{ scaleX: frontScaleX }, { scaleY: flipLiftScale }],
                      },
                    ]}
                  >
                    {/* SECTION 1: Top Image + Brand Route + Amount & Denominations */}
                    <View style={styles.ticketTopSection}>
                      <View style={[styles.ticketHeroImageWrap, isCompactPhone && { height: 148 }]}>
                        {ticketHeroUri ? (
                          <>
                            {/* Seamless left & right edge-color extension so contain never shows a seam or partition */}
                            <View
                              style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                bottom: 0,
                                width: '50%',
                                overflow: 'hidden',
                              }}
                              pointerEvents="none"
                            >
                              <ExpoImage
                                source={{ uri: ticketHeroUri }}
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                  bottom: 0,
                                  width: 2400,
                                }}
                                contentFit="fill"
                                blurRadius={4}
                                cachePolicy="memory-disk"
                              />
                            </View>
                            <View
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: 0,
                                bottom: 0,
                                width: '50%',
                                overflow: 'hidden',
                              }}
                              pointerEvents="none"
                            >
                              <ExpoImage
                                source={{ uri: ticketHeroUri }}
                                style={{
                                  position: 'absolute',
                                  right: 0,
                                  top: 0,
                                  bottom: 0,
                                  width: 2400,
                                }}
                                contentFit="fill"
                                blurRadius={4}
                                cachePolicy="memory-disk"
                              />
                            </View>
                            <ExpoImage
                              source={{ uri: ticketHeroUri }}
                              style={StyleSheet.absoluteFillObject}
                              contentFit="contain"
                              cachePolicy="memory-disk"
                            />
                          </>
                        ) : (
                          <View style={styles.ticketHeroFallback}>
                            {renderBrandLogo(selectedBrand, true)}
                          </View>
                        )}
                        <LinearGradient
                          colors={['transparent', 'rgba(15, 23, 42, 0.52)']}
                          style={StyleSheet.absoluteFillObject}
                          pointerEvents="none"
                        />
                        <View style={styles.ticketHeroTagPill}>
                          <Text style={styles.ticketHeroTagText}>
                            {(selectedBrand.redemptionType || 'Online').toUpperCase()} VOUCHER
                          </Text>
                        </View>
                      </View>

                      {/* Route-style Title Row */}
                      <View style={styles.ticketRouteRow}>
                        <Text style={styles.ticketRouteOrigin}>CI Points</Text>
                        <View style={styles.ticketRouteConnector}>
                          <View style={styles.ticketRouteDashedLine} />
                          <CikkaIcon name="Gift" size={14} color="#0F172A" />
                          <View style={styles.ticketRouteDashedLine} />
                        </View>
                        <Text style={styles.ticketRouteDest} numberOfLines={1}>
                          {selectedBrand.title}
                        </Text>
                      </View>

                      {/* Gift Card Value Input Row */}
                      <View style={styles.ticketValueBlock}>
                        <Text style={styles.heroCardSubtitle}>GIFT CARD WORTH</Text>
                        <TouchableOpacity
                          style={styles.heroAmountRow}
                          activeOpacity={1}
                          onPress={() => customInputRef.current?.focus()}
                          accessibilityLabel="Gift Card Value"
                        >
                          <Text style={styles.heroAmountCurrency}>₹</Text>
                          <TextInput
                            ref={customInputRef}
                            style={[
                              styles.heroAmountTextInput,
                              {
                                width: isAmountFocused ? 150 : Math.max(64, (String(denomination).length || 1) * 23 + 12),
                              },
                            ]}
                            value={isAmountFocused ? customAmountInput : String(denomination)}
                            onChangeText={handleInlineAmountChange}
                            onFocus={() => {
                              setIsAmountFocused(true);
                              setCustomAmountInput(String(denomination));
                            }}
                            onBlur={handleInlineAmountBlur}
                            keyboardType="number-pad"
                            maxLength={6}
                            selectTextOnFocus
                            placeholder="100"
                            placeholderTextColor="#94A3B8"
                            underlineColorAndroid="transparent"
                            returnKeyType="done"
                            onSubmitEditing={() => {
                              Keyboard.dismiss();
                              handleInlineAmountBlur();
                            }}
                          />
                          {!isAmountFocused && (
                            <TouchableOpacity
                              style={styles.heroEditPencilWrap}
                              activeOpacity={0.7}
                              onPress={() => customInputRef.current?.focus()}
                              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                              accessibilityLabel="Edit Amount"
                            >
                              <CikkaIcon name="Edit2" size={13} color="#475569" />
                            </TouchableOpacity>
                          )}
                        </TouchableOpacity>
                        {customAmountError ? (
                          <Text style={styles.heroAmountErrorText}>{customAmountError}</Text>
                        ) : null}
                      </View>

                      {/* Popular Denominations Pills */}
                      <View style={styles.detailDenomSection}>
                        <Text style={styles.presetPillsLabel}>SELECT DENOMINATION</Text>
                        <View style={styles.customPresetPillsRow}>
                          {brandAmountRules.presets.map((amt) => {
                            const isSelected = denomination === amt;
                            return (
                              <TouchableOpacity
                                key={amt}
                                style={[
                                  styles.customPresetPill,
                                  isSelected && styles.customPresetPillActive,
                                ]}
                                activeOpacity={0.75}
                                onPress={() => {
                                  setDenomination(amt);
                                  setCustomAmountInput(String(amt));
                                  setCustomAmountError(null);
                                  setIsAmountFocused(false);
                                  Keyboard.dismiss();
                                }}
                              >
                                <Text
                                  style={[
                                    styles.customPresetPillText,
                                    isSelected && styles.customPresetPillTextActive,
                                  ]}
                                >
                                  ₹{amt.toLocaleString()}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    </View>

                    {/* PERFORATION 1 */}
                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#77C2F5' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#77C2F5' }]} />
                    </View>

                    {/* SECTION 2: Points Breakdown, Validity & Usage Details */}
                    <View style={styles.ticketMiddleSection}>
                      <View style={styles.ticketTimingRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.ticketBigStat}>{calculatedPts.toLocaleString()} Pts</Text>
                          <Text style={styles.ticketSubStat}>
                            {`Face value ₹${Number(denomination).toLocaleString('en-IN')}`}
                          </Text>
                        </View>

                        <View style={styles.ticketMidDurationWrap}>
                          <Text style={styles.ticketDurationText}>Instant</Text>
                        </View>

                        <View style={{ flex: 1, alignItems: 'flex-end' }}>
                          <Text style={styles.ticketBigStat}>{availableCiPoints.toLocaleString()}</Text>
                          <Text
                            style={[
                              styles.ticketSubStat,
                              { color: hasSufficientPoints ? '#10B981' : '#EF4444', fontWeight: '700' },
                            ]}
                          >
                            {hasSufficientPoints ? 'Available Pts' : `Need ${pointsShortfall.toLocaleString()} more`}
                          </Text>
                          {!hasSufficientPoints && walletOnlyPoints > 0 ? (
                            <TouchableOpacity onPress={openWalletWithdraw} activeOpacity={0.8}>
                              <Text style={[styles.ticketSubStat, { color: '#6366F1', fontWeight: '700' }]}>
                                Withdraw points from Rewards Wallet
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </View>

                      <View style={styles.ticketMetaGrid}>
                        <View style={styles.ticketMetaCol}>
                          <Text style={styles.ticketMetaLabel}>REDEEM</Text>
                          <Text style={styles.ticketMetaValue}>{selectedBrand.redemptionType || 'Online'}</Text>
                        </View>
                        <View style={styles.ticketMetaCol}>
                          <Text style={styles.ticketMetaLabel}>VALIDITY</Text>
                          <Text style={styles.ticketMetaValue}>{formatBrandValidity(selectedBrand.voucherExpiryInMonths)}</Text>
                        </View>
                        <View style={styles.ticketMetaCol}>
                          <Text style={styles.ticketMetaLabel}>USAGE</Text>
                          <Text style={styles.ticketMetaValue}>Multiple times</Text>
                        </View>
                      </View>

                      <View style={styles.ticketInfoLinksRow}>
                        <TouchableOpacity
                          style={styles.ticketInfoLinkPill}
                          activeOpacity={0.75}
                          onPress={() => flipTicketTo('redeem')}
                        >
                          <CikkaIcon name="HelpCircle" size={14} color="#0A4BFF" />
                          <Text style={styles.ticketInfoLinkText}>How to redeem</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.ticketInfoLinkPill}
                          activeOpacity={0.75}
                          onPress={() => flipTicketTo('terms')}
                        >
                          <CikkaIcon name="FileText" size={14} color="#0A4BFF" />
                          <Text style={styles.ticketInfoLinkText}>Terms & conditions</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* PERFORATION 2 */}
                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#5FB1EE' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#5FB1EE' }]} />
                    </View>

                    {/* SECTION 3: Bottom Ticket Barcode Strip */}
                    <View style={styles.ticketBarcodeSection}>
                      <ExpoImage
                        source={TICKET_BARCODE_IMG}
                        style={{ width: '100%', height: 42 }}
                        contentFit="fill"
                        cachePolicy="memory-disk"
                      />
                      {redeemError ? (
                        <Text style={styles.redeemErrorText}>{redeemError}</Text>
                      ) : null}
                    </View>
                  </Animated.View>

                  {/* BACKSIDE OF TICKET (flipped for Terms / How to Redeem) */}
                  <Animated.View
                    pointerEvents={ticketBackSide !== 'none' ? 'auto' : 'none'}
                    style={[
                      styles.ticketBackShell,
                      {
                        opacity: backOpacity,
                        transform: [{ scaleX: backScaleX }, { scaleY: flipLiftScale }],
                      },
                    ]}
                  >
                    <View style={styles.ticketBackTopSection}>
                      <View style={styles.ticketBackHeaderRow}>
                        <View style={styles.ticketBackTitleWrap}>
                          <Text style={styles.ticketBackBrandEyebrow} numberOfLines={1}>
                            {selectedBrand.title.toUpperCase()} · TICKET DETAILS
                          </Text>
                          <Text style={styles.ticketBackTitle}>
                            {activeBackSide === 'terms' ? 'Terms & conditions' : 'How to redeem'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* PERFORATION 1 (mirrors ticket front) */}
                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#77C2F5' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#77C2F5' }]} />
                    </View>

                    {/* Scrollable Terms / Instructions List */}
                    <ScrollView
                      style={styles.ticketBackScroll}
                      contentContainerStyle={styles.ticketBackScrollContent}
                      showsVerticalScrollIndicator={false}
                      nestedScrollEnabled
                    >
                      {backItems.map((item, idx) => (
                        <View key={`back_item_${idx}`} style={styles.ticketBackStepRow}>
                          <View style={styles.ticketBackStepBadge}>
                            <Text style={styles.ticketBackStepNum}>{idx + 1}</Text>
                          </View>
                          <Text style={styles.ticketBackStepText}>{item}</Text>
                        </View>
                      ))}
                    </ScrollView>

                    {/* PERFORATION 2 */}
                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#5FB1EE' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#5FB1EE' }]} />
                    </View>

                    <View style={styles.ticketBackFooter}>
                      <Text style={styles.ticketBackFooterMeta} numberOfLines={1}>
                        {selectedBrand.title}
                      </Text>
                      <TouchableOpacity
                        style={styles.ticketBackDoneBtn}
                        activeOpacity={0.85}
                        onPress={flipTicketBack}
                      >
                        <Text style={styles.ticketBackDoneText}>Back to ticket</Text>
                      </TouchableOpacity>
                    </View>
                  </Animated.View>
                </View>
              </View>

              {/* Bottom Floating Ticket Action Dock */}
              <View
                style={[
                  styles.ticketBottomDock,
                  { paddingBottom: Math.max(insets.bottom + 18, Platform.OS === 'android' ? 32 : 24) },
                  confirmModalVisible && { opacity: 0.15 },
                ]}
              >
                <View
                  style={[styles.ticketDockMainBtn, !hasSufficientPoints && { opacity: 0.65 }]}
                  onLayout={(e) => {
                    swipeTrackWidthRef.current = e.nativeEvent.layout.width;
                  }}
                >
                  <Animated.View
                    {...redeemSwipePanResponder.panHandlers}
                    style={[
                      styles.ticketDockBadge,
                      {
                        zIndex: 2,
                        transform: [{ translateX: swipeTranslateX }],
                        cursor: hasSufficientPoints ? 'grab' : 'default',
                      } as any,
                    ]}
                  >
                    <CikkaIcon name="ChevronRight" size={24} color="#33A1EE" />
                  </Animated.View>
                  <Animated.Text
                    style={[
                      styles.ticketDockMainText,
                      {
                        opacity: swipeTextOpacity,
                        transform: [{ translateX: swipeTextTranslateX }],
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {hasSufficientPoints ? 'Swipe to Redeem' : 'Insufficient CI Points'}
                  </Animated.Text>
                  <Animated.View
                    style={[styles.ticketDockChevrons, { opacity: swipeChevronsOpacity }]}
                    pointerEvents="none"
                  >
                    <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.55)" />
                    <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.8)" />
                    <CikkaIcon name="ChevronRight" size={16} color="#FFFFFF" />
                  </Animated.View>
                </View>
              </View>

              {confirmModalVisible && (
                <View style={styles.nestedConfirmOverlay}>
                  <CikkaBlurBackdrop
                    onPress={closeConfirmModal}
                    blurIntensity={22}
                    blurRadius={8}
                    darkness="rgba(12, 48, 92, 0.48)"
                  />

                  <Animated.View style={[styles.confirmSheetWrap, { transform: [{ translateY: slideAnim }] }]}>
                    <View style={styles.confirmSheetCard}>
                      <Text style={styles.confirmPointsTitle}>
                        {calculatedPts.toLocaleString()} CI Pts
                      </Text>
                      <Text style={styles.confirmSubtitle}>CONFIRM REDEMPTION</Text>

                      <View style={styles.confirmShieldBox}>
                        <View style={styles.shieldIconWrap}>
                          <CikkaIcon name="ShieldCheck" size={24} color="#0A4BFF" />
                        </View>
                        <Text style={styles.confirmShieldText}>
                          You are exchanging your CI points for this premium reward.
                        </Text>
                      </View>

                      {redeemError && (
                        <Text style={styles.redeemErrorText}>{redeemError}</Text>
                      )}

                      <TouchableOpacity
                        style={[styles.confirmRedeemNowBtn, !hasSufficientPoints && { opacity: 0.45 }]}
                        activeOpacity={hasSufficientPoints ? 0.88 : 1}
                        onPress={handleExecuteRedeem}
                        disabled={isRedeeming || !hasSufficientPoints}
                      >
                        {isRedeeming ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <ActivityIndicator size="small" color="#FFFFFF" />
                            <Text style={styles.confirmRedeemNowText}>Generating Voucher...</Text>
                          </View>
                        ) : (
                          <>
                            <Text style={styles.confirmRedeemNowText}>Redeem Now</Text>
                            <CikkaIcon name="ArrowRight" size={18} color="#FFFFFF" />
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </Animated.View>
                </View>
              )}

              {/* ========================================================================= */}
              {/* C. INFO BOTTOM SHEET OVERLAY (How to redeem / Terms) */}
              {/* ========================================================================= */}
              {renderInfoBottomSheet(selectedBrand || generatedVoucher?.brand || null)}
            </View>
          );
        })()}
      </Modal>

      {/* ========================================================================= */}
      {/* 6. VOUCHER READY / SUCCESS SCREEN matching Photo 4 & 5 */}
      {/* ========================================================================= */}
      <Modal
        visible={!!generatedVoucher}
        animationType="none"
        transparent={false}
        onRequestClose={() => {
          setTicketBackSide('none');
          ticketFlipAnim.setValue(0);
          setGeneratedVoucher(null);
        }}
      >
        {generatedVoucher && (() => {
          // Pure 2D horizontal card flip (scaleX + subtle scaleY) keeps z = 0 on iOS CoreAnimation,
          // preventing 3D Z-plane intersection/clipping with the LinearGradient backdrop & header.
          const frontScaleX = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.5, 0, 0.5, 1],
            outputRange: [0.02, 0.02, 1, 0.02, 0.02],
          });
          const backScaleX = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.5, 0, 0.5, 1],
            outputRange: [1, 0.02, 0.02, 0.02, 1],
          });
          const flipLiftScale = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.5, 0, 0.5, 1],
            outputRange: [1, 0.96, 1, 0.96, 1],
          });
          const frontOpacity = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.501, -0.499, 0, 0.499, 0.501, 1],
            outputRange: [0, 0, 1, 1, 1, 0, 0],
          });
          const backOpacity = ticketFlipAnim.interpolate({
            inputRange: [-1, -0.501, -0.499, 0, 0.499, 0.501, 1],
            outputRange: [1, 1, 0, 0, 0, 1, 1],
          });
          const activeBackSide = ticketBackSide === 'terms' ? 'terms' : 'redeem';
          const backItems =
            activeBackSide === 'terms'
              ? getBrandTerms(generatedVoucher.brand)
              : getBrandRedeemInstructions(generatedVoucher.brand);
          const closeSuccessModal = () => {
            setTicketBackSide('none');
            ticketFlipAnim.setValue(0);
            setGeneratedVoucher(null);
          };
          return (
            <View style={styles.successScreenContainer}>
              <LinearGradient
                colors={['#33A1EE', '#6FBDF5', '#B2D9FA', '#62B2ED', '#39A0ED']}
                locations={[0, 0.16, 0.36, 0.76, 1]}
                style={StyleSheet.absoluteFillObject}
                pointerEvents="none"
              />

              {/* Header over Sky Blue */}
              <View style={[styles.detailHeader, { paddingTop: Math.max(insets.top + 6, 36) }]}>
                <View style={{ width: 38 }} />

                <Text style={styles.detailHeaderTitle} numberOfLines={1}>
                  {generatedVoucher.brand.title}
                </Text>

                <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(38)}
                  style={styles.detailCircleBtn}
                  onPress={closeSuccessModal}
                  activeOpacity={0.8}
                >
                  <CikkaIcon name="X" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <ScrollView
                contentContainerStyle={[
                  styles.detailScrollContent,
                  isTablet && winHeight >= 900 && {
                    flexGrow: 1,
                    justifyContent: 'center',
                  },
                  { paddingTop: 28, paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom + 110, 120) },
                ]}
                showsVerticalScrollIndicator={false}
                style={[
                  { flex: 1 },
                  confirmModalVisible && {
                    opacity: 0.18,
                    ...(Platform.OS === 'web' ? ({ filter: 'blur(8px)', WebkitFilter: 'blur(8px)' } as any) : {}),
                  },
                ]}
              >
                {/* 3D Flippable Crisp White Perforated Ticket Card */}
                <View
                  style={[
                    styles.ticketFlipStage,
                    {
                      maxWidth: isTablet ? 460 : 420,
                      width: '100%',
                      alignSelf: 'center',
                      ...(winHeight < 760 ? { transform: [{ scale: 0.88 }], marginVertical: -24 } : {}),
                      ...(isCompactPhone ? { transform: [{ scale: 0.84 }], marginTop: -8, marginBottom: -28 } : {}),
                    },
                  ]}
                >
                  <Animated.View
                    pointerEvents={ticketBackSide === 'none' ? 'auto' : 'none'}
                    style={[
                      styles.ticketCardShell,
                      {
                        opacity: frontOpacity,
                        transform: [{ scaleX: frontScaleX }, { scaleY: flipLiftScale }],
                      },
                    ]}
                  >
                    {/* SECTION 1: Heading + Brand + Card Worth */}
                    <View style={[styles.ticketTopSection, { alignItems: 'center', paddingTop: 22, paddingBottom: 16 }]}>
                      <Text style={styles.successMainHeader}>Your card is ready to use</Text>
                      <Text style={styles.successTimestamp}>{generatedVoucher.timestamp}</Text>

                      <View style={{ marginTop: 14, marginBottom: 6 }}>
                        {renderBrandLogo(generatedVoucher.brand, true)}
                      </View>

                      <Text style={styles.heroCardSubtitle}>GIFT CARD WORTH</Text>
                      <Text style={styles.successCardWorth}>₹{generatedVoucher.amount.toLocaleString()}</Text>
                    </View>

                    {/* PERFORATION 1 */}
                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#81C6F7' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#81C6F7' }]} />
                    </View>

                    {/* SECTION 2: Credentials, Share, Meta Grid & Info Links */}
                    <View style={styles.ticketMiddleSection}>
                      {/* Card No. & PIN Credentials Box */}
                      <View style={styles.credentialsCard}>
                        <View style={styles.credentialRow}>
                          <Text style={styles.credentialLabel}>Card no.</Text>
                          <View style={styles.credentialValueWrap}>
                            <Text style={styles.credentialValue}>{generatedVoucher.cardNumber}</Text>
                            <TouchableOpacity accessibilityLabel="Copy card number"
                              onPress={() => handleCopy(generatedVoucher.cardNumber, 'card')}
                              activeOpacity={0.7}
                              style={styles.copyBtn}
                            >
                              <CikkaIcon
                                name={copiedField === 'card' ? 'Check' : 'Copy'}
                                size={16}
                                color={copiedField === 'card' ? '#10B981' : '#0A4BFF'}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        {generatedVoucher.cardPin ? (
                          <>
                            <View style={styles.credentialDivider} />
                            <View style={styles.credentialRow}>
                              <Text style={styles.credentialLabel}>PIN</Text>
                              <View style={styles.credentialValueWrap}>
                                <Text style={styles.credentialValue}>{generatedVoucher.cardPin}</Text>
                                <TouchableOpacity accessibilityLabel="Copy PIN"
                                  onPress={() => handleCopy(generatedVoucher.cardPin!, 'pin')}
                                  activeOpacity={0.7}
                                  style={styles.copyBtn}
                                >
                                  <CikkaIcon
                                    name={copiedField === 'pin' ? 'Check' : 'Copy'}
                                    size={16}
                                    color={copiedField === 'pin' ? '#10B981' : '#0A4BFF'}
                                  />
                                </TouchableOpacity>
                              </View>
                            </View>
                          </>
                        ) : null}
                      </View>

                      {/* Share Pill Button */}
                      <TouchableOpacity
                        style={styles.shareBtn}
                        activeOpacity={0.8}
                        onPress={handleShare}
                      >
                        <CikkaIcon name="Share2" size={15} color="#0A4BFF" />
                        <Text style={styles.shareBtnText}>Share Voucher</Text>
                      </TouchableOpacity>

                      {/* 3 Info Meta Columns matching Detail Ticket */}
                      <View style={styles.ticketMetaGrid}>
                        <View style={styles.ticketMetaCol}>
                          <Text style={styles.ticketMetaLabel}>REDEEM</Text>
                          <Text style={styles.ticketMetaValue}>{generatedVoucher.brand.redemptionType || 'Online'}</Text>
                        </View>
                        <View style={styles.ticketMetaCol}>
                          <Text style={styles.ticketMetaLabel}>VALIDITY</Text>
                          <Text style={styles.ticketMetaValue}>{generatedVoucher.validTill || 'Never Expires'}</Text>
                        </View>
                        <View style={styles.ticketMetaCol}>
                          <Text style={styles.ticketMetaLabel}>USAGE</Text>
                          <Text style={styles.ticketMetaValue}>Multiple times</Text>
                        </View>
                      </View>

                      {/* Info Links Pills (3D Flip) */}
                      <View style={[styles.ticketInfoLinksRow, { marginBottom: 8 }]}>
                        <TouchableOpacity
                          style={styles.ticketInfoLinkPill}
                          activeOpacity={0.75}
                          onPress={() => flipTicketTo('redeem')}
                        >
                          <CikkaIcon name="HelpCircle" size={14} color="#0A4BFF" />
                          <Text style={styles.ticketInfoLinkText}>How to redeem</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.ticketInfoLinkPill}
                          activeOpacity={0.75}
                          onPress={() => flipTicketTo('terms')}
                        >
                          <CikkaIcon name="FileText" size={14} color="#0A4BFF" />
                          <Text style={styles.ticketInfoLinkText}>Terms & conditions</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        style={[styles.ticketInfoLinkPill, { width: '100%', flex: 0 }]}
                        activeOpacity={0.75}
                        onPress={() => setShowHelpSupport(true)}
                      >
                        <CikkaIcon name="MessageSquare" size={14} color="#0A4BFF" />
                        <Text style={styles.ticketInfoLinkText}>Contact support</Text>
                      </TouchableOpacity>
                    </View>

                    {/* PERFORATION 2 */}
                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#5FB1EE' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#5FB1EE' }]} />
                    </View>

                    {/* SECTION 3: Bottom Ticket Barcode Strip */}
                    <View style={styles.ticketBarcodeSection}>
                      <ExpoImage
                        source={TICKET_BARCODE_IMG}
                        style={{ width: '100%', height: 42 }}
                        contentFit="fill"
                        cachePolicy="memory-disk"
                      />
                    </View>
                  </Animated.View>

                  {/* BACKSIDE OF TICKET (flipped for Terms / How to Redeem) */}
                  <Animated.View
                    pointerEvents={ticketBackSide !== 'none' ? 'auto' : 'none'}
                    style={[
                      styles.ticketBackShell,
                      {
                        opacity: backOpacity,
                        transform: [{ scaleX: backScaleX }, { scaleY: flipLiftScale }],
                      },
                    ]}
                  >
                    <View style={styles.ticketBackTopSection}>
                      <View style={styles.ticketBackHeaderRow}>
                        <View style={styles.ticketBackTitleWrap}>
                          <Text style={styles.ticketBackBrandEyebrow} numberOfLines={1}>
                            {generatedVoucher.brand.title.toUpperCase()} · TICKET DETAILS
                          </Text>
                          <Text style={styles.ticketBackTitle}>
                            {activeBackSide === 'terms' ? 'Terms & conditions' : 'How to redeem'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#77C2F5' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#77C2F5' }]} />
                    </View>

                    <ScrollView
                      style={styles.ticketBackScroll}
                      contentContainerStyle={styles.ticketBackScrollContent}
                      showsVerticalScrollIndicator={false}
                      nestedScrollEnabled
                    >
                      {backItems.map((item, idx) => (
                        <View key={`success_back_item_${idx}`} style={styles.ticketBackStepRow}>
                          <View style={styles.ticketBackStepBadge}>
                            <Text style={styles.ticketBackStepNum}>{idx + 1}</Text>
                          </View>
                          <Text style={styles.ticketBackStepText}>{item}</Text>
                        </View>
                      ))}
                    </ScrollView>

                    <View style={styles.ticketPerforationRow}>
                      <View style={[styles.ticketNotchLeft, { backgroundColor: '#5FB1EE' }]} />
                      <View style={styles.ticketDashedDivider} />
                      <View style={[styles.ticketNotchRight, { backgroundColor: '#5FB1EE' }]} />
                    </View>

                    <View style={styles.ticketBackFooter}>
                      <Text style={styles.ticketBackFooterMeta} numberOfLines={1}>
                        {generatedVoucher.brand.title}
                      </Text>
                      <TouchableOpacity
                        style={styles.ticketBackDoneBtn}
                        activeOpacity={0.85}
                        onPress={flipTicketBack}
                      >
                        <Text style={styles.ticketBackDoneText}>Back to ticket</Text>
                      </TouchableOpacity>
                    </View>
                  </Animated.View>
                </View>
              </ScrollView>

              {/* ========================================================================= */}
              {/* INFO BOTTOM SHEET OVERLAY (How to redeem / Terms) – in success screen  */}
              {/* ========================================================================= */}
              {renderInfoBottomSheet(generatedVoucher?.brand || null)}

              {/* BRAND VOUCHER SHARE MODAL */}
              {isShareModalOpen && (
                <View style={styles.nestedConfirmOverlay}>
                  <CikkaBlurBackdrop
                    onPress={() => setIsShareModalOpen(false)}
                    blurIntensity={16}
                    blurRadius={6}
                    darkness="rgba(8, 6, 16, 0.5)"
                    inModal={true}
                  />
                  <BrandVoucherShareModal
                    visible={isShareModalOpen}
                    onClose={() => setIsShareModalOpen(false)}
                    brand={generatedVoucher?.brand || selectedBrand || null}
                    voucher={generatedVoucher}
                    isDirectContent={true}
                  />
                </View>
              )}
            </View>
          );
        })()}
      </Modal>

      {/* ========================================================================= */}
      {/* 8. HELP & SUPPORT MODAL (After Taking Coupons) */}
      {/* ========================================================================= */}
      <Modal
        visible={showHelpSupport}
        animationType="none"
        onRequestClose={() => setShowHelpSupport(false)}
      >
        <HelpSupportScreen
          onBack={() => setShowHelpSupport(false)}
          onClose={() => setShowHelpSupport(false)}
        />
      </Modal>

      {/* QUICK COUPON DISCOVERY SHARE MODAL (Direct from Grid Cards) */}
      {cardShareBrand && (
        <BrandVoucherShareModal
          visible={!!cardShareBrand}
          onClose={() => setCardShareBrand(null)}
          brand={cardShareBrand}
          voucher={null}
        />
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
    width: '100%',
  },
  lowerVouchersSheet: {
    backgroundColor: '#090810',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 18,
    paddingHorizontal: 14,
    paddingBottom: 24,
    minHeight: 500,
  },

  // Search Bar
  searchBarContainer: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 10,
    zIndex: 20,
  },
  searchBarContainerOpen: {
    paddingTop: 0,
    paddingBottom: 10,
    backgroundColor: '#090810',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    height: 44,
    paddingHorizontal: 16,
    borderWidth: 0,
    borderColor: 'transparent',
    backgroundColor: '#15131E',
    overflow: 'hidden',
    position: 'relative',
  },
  searchBarBlueHero: {
    borderRadius: 999,
    height: 42,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.42)',
  },
  searchBarActiveGlow: {
    borderRadius: 16,
    borderWidth: 0,
    borderColor: 'transparent',
    backgroundColor: 'rgba(22, 20, 36, 0.95)',
  },
  searchInputArea: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    position: 'relative',
    marginLeft: 10,
  },
  searchInput: {
    width: '100%',
    height: '100%',
    color: '#FFFFFF',
    fontSize: 14.5,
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
  cancelBtnWrap: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'flex-end',
    width: 68,
  },
  searchScreenCancelBtn: {
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchScreenCancelText: {
    color: '#A78BFA',
    fontSize: 14.5,
    fontWeight: '600',
  },
  smartSearchRow: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  smartSearchPrefixText: {
    color: '#8E95A5',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  smartSearchClipper: {
    flex: 1,
    height: 22,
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
    color: '#8E95A5',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  clearBtn: {
    padding: 6,
  },

  // Content Container & Search Overlay
  contentContainer: {
    flex: 1,
    position: 'relative',
    width: '100%',
    overflow: 'visible',
    zIndex: 1,
  },
  mainFeedWrap: {
    flex: 1,
    width: '100%',
    overflow: 'visible',
  },
  whiteGreetingPillOuter: {
    paddingHorizontal: 24,
    paddingTop: 0,
    paddingBottom: 8,
    alignItems: 'center',
    position: 'relative',
    zIndex: 60,
  },
  whiteSearchOnlyPill: {
    position: 'relative',
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  whiteSearchIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  glassSearchTopSheen: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    zIndex: 2,
  },
  whiteSearchOnlyInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: 0,
    ...(Platform.OS === 'web'
      ? ({
        outline: 'none',
        outlineStyle: 'none',
        outlineWidth: 0,
        boxShadow: 'none',
      } as any)
      : {}),
  },
  whiteSearchClearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteGreetingPill: {
    width: '100%',
    maxWidth: 330,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 8,
    paddingRight: 8,
    shadowColor: '#0A4B9C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 5,
  },
  whitePillLeftTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 8,
  },
  whitePillAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
  whitePillAvatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillAvatarInitial: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  whitePillGreetingTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  whitePillGreetingLabel: {
    color: '#9CA3AF',
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 14,
  },
  whitePillUserName: {
    color: '#0F172A',
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  whitePillRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  whitePillBellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  whitePillBellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
  },
  whitePillSearchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchOverlayRoot: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#090810',
    zIndex: 10,
  },
  searchScreenScroll: {
    flex: 1,
  },
  searchScreenContent: {
    paddingBottom: 90,
  },
  searchIdeaSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
    marginTop: 4,
  },
  searchIdeaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  searchIdeaTitle: {
    color: '#C084FC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  searchChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  searchChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#161424',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  searchChipText: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '600',
  },
  recentSearchesSection: {
    marginBottom: 26,
  },
  recentSearchesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  recentSearchesTitle: {
    color: '#8E8A9F',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  clearRecentBtnText: {
    color: '#C084FC',
    fontSize: 12,
    fontWeight: '700',
  },
  recentClustersScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 16,
  },
  recentClusterItemWrap: {
    position: 'relative',
    alignItems: 'center',
    width: 74,
    overflow: 'visible',
  },
  recentClusterItem: {
    alignItems: 'center',
    width: '100%',
    overflow: 'visible',
  },
  recentAvatarCircleWrap: {
    position: 'relative',
    width: 48,
    height: 48,
    marginBottom: 6,
    overflow: 'visible',
  },
  recentAvatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1E1B2E',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    overflow: 'hidden',
  },
  recentAvatarImg: {
    width: '100%',
    height: '100%',
  },
  recentAvatarGrad: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeRecentBtn: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#2A273D',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    elevation: 4,
  },
  clusterTitle: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 2,
    textAlign: 'center',
    width: '100%',
  },
  clusterSavingsText: {
    color: '#10B981',
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  topBrandsSection: {
    paddingBottom: 20,
  },
  topBrandsTitle: {
    color: '#8E8A9F',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 14,
    paddingHorizontal: 16,
    textTransform: 'uppercase',
  },
  topBrandsContainer: {
    paddingHorizontal: 16,
  },
  topBrandRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  topBrandTile: {
    flex: 1,
    alignItems: 'flex-start',
  },
  topBrandTileEmpty: {
    flex: 1,
  },
  topBrandImageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#161424',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  topBrandTileTitle: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    width: '100%',
  },
  topBrandSaveText: {
    color: '#10B981',
    fontSize: 10.5,
    fontWeight: '800',
    marginTop: 2,
  },
  searchResultsSection: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  resultsCountHeader: {
    marginBottom: 14,
  },
  resultsCountText: {
    color: '#A78BFA',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  searchResultsGrid: {
    width: '100%',
  },
  emptySearchContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptySearchTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 14,
    textAlign: 'center',
  },
  emptySearchSubtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptySearchSuggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 20,
    justifyContent: 'center',
  },
  emptySuggestionPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#161424',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  emptySuggestionText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
  },

  // Category Pills
  categoryPillsWrapper: {
    height: 40,
    flexGrow: 0,
    flexShrink: 0,
    justifyContent: 'center',
  },
  categoryPillsScroll: {
    flexGrow: 0,
    flexShrink: 0,
    height: 40,
    ...(Platform.OS === 'web'
      ? ({
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      } as any)
      : {}),
  },
  categoryPillsContent: {
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
    flexDirection: 'row',
  },
  categoryPill: {
    paddingHorizontal: 15,
    height: 33,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.36)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
    shadowColor: '#0B3B82',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryPillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  categoryPillTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  heroShowcaseStage: {
    width: '100%',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    marginTop: 0,
    marginBottom: 4,
  },
  heroCenterStats: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    width: '100%',
    zIndex: 8,
  },
  heroPointsCaption: {
    color: 'rgba(255, 255, 255, 0.96)',
    fontSize: 13.5,
    fontWeight: '600',
    marginBottom: 0,
    letterSpacing: 0.1,
  },
  heroPointsBigValue: {
    width: '100%',
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 66,
    lineHeight: 76,
    fontWeight: '900',
    letterSpacing: -1.5,
    textShadowColor: 'rgba(14, 78, 158, 0.18)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
  heroPointsSubValue: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  heroWithdrawBtn: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  heroWithdrawBtnText: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 12.5,
    fontWeight: '600',
  },
  floatAssetBurger: {
    position: 'absolute',
    top: -12,
    left: -12,
    width: 118,
    height: 110,
    zIndex: 4,
  },
  floatAssetAirplane: {
    position: 'absolute',
    top: -16,
    right: -32,
    width: 196,
    height: 128,
    zIndex: 4,
  },
  floatAssetTravelBag: {
    position: 'absolute',
    bottom: -46,
    left: -12,
    width: 122,
    height: 142,
    zIndex: 4,
  },
  floatAssetController: {
    position: 'absolute',
    bottom: -38,
    right: -16,
    width: 128,
    height: 112,
    zIndex: 4,
  },
  categoryBreadcrumbRow: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 2,
    zIndex: 12,
  },
  categoryBreadcrumbChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  categoryBreadcrumbText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  carouselFallbackWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 10,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  paginationDotActive: {
    width: 18,
    backgroundColor: '#FFFFFF',
  },
  primaryCtaPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0A4BFF',
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: '#072E9E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  primaryCtaPillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.1,
    maxWidth: 185,
  },
  primaryCtaArrowBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Discovery Feed Styles
  adCarouselContainer: {
    width: '100%',
    marginBottom: 16,
    marginTop: 2,
  },
  feedSection: {
    marginBottom: 20,
  },
  feedHeaderRow: {
    marginBottom: 12,
    marginTop: 4,
  },
  feedTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  feedSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  // Professional Category Spotlight Card Container
  zeptoSpotlightCard: {
    borderRadius: 20,
    padding: 14,
    marginBottom: 22,
    marginTop: 4,
    borderWidth: 1,
    overflow: 'hidden',
  },
  zeptoSpotlightHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  zeptoSpotlightTitleWrap: {
    flex: 1,
    marginRight: 10,
  },
  zeptoSpotlightBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 5,
  },
  zeptoSpotlightBadgeText: {
    color: '#94A3B8',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  zeptoSpotlightTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  zeptoSpotlightSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  zeptoSeeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  zeptoSeeAllText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  zeptoGridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginBottom: 10,
  },
  zeptoExploreMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 6,
    marginTop: 2,
  },
  zeptoExploreMoreBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#E2E8F0',
    letterSpacing: 0.1,
  },
  catalogCtaCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  catalogCtaTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
  },
  catalogCtaSub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 14,
    maxWidth: 300,
  },
  catalogCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
  },
  catalogCtaBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // 3-Column Grid matching user format
  gridScrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  gridContainer: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  brandTileCard: {
    flex: 1,
    alignItems: 'flex-start',
  },
  emptyTilePlaceholder: {
    flex: 1,
  },
  tileImageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#161424',
    marginBottom: 8,
    position: 'relative',
  },
  tileShareBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(9, 8, 16, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 12,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
    width: '100%',
  },
  tileRedeemText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#C4B5FD',
    lineHeight: 14,
    width: '100%',
  },
  tileCategory: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8E8A9F',
    marginBottom: 4,
    width: '100%',
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  savePrefix: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.3,
  },
  saveNumber: {
    fontSize: 14,
    fontWeight: '900',
    color: '#10B981',
  },
  saveSuffix: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },

  // 1. MakeMyTrip Logo
  mmtLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mmtMakeText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  mmtMyText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#EF4444',
  },
  mmtTripText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  mmtSubText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#60A5FA',
    letterSpacing: 1.5,
    marginTop: 4,
  },

  // 2. PlayStation Logo
  playstationLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  playstationLabelText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#818CF8',
    letterSpacing: 1.8,
    marginTop: 6,
  },

  // 3. Apple Gift Logo
  appleLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  appleLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    marginTop: 8,
  },

  // 4. Swiggy Logo
  swiggyLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  swiggyLogoText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#EA580C',
    letterSpacing: 1.5,
  },

  // 5. Myntra Logo
  myntraLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  myntraMLogo: {
    fontSize: 48,
    fontWeight: '900',
    color: '#EC4899',
    letterSpacing: -1,
    lineHeight: 52,
  },
  myntraLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#F472B6',
    letterSpacing: 2,
    marginTop: 2,
  },

  // 6. Starbucks Logo
  starbucksLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starbucksLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#10B981',
    letterSpacing: 1.8,
    marginTop: 6,
  },

  // 7. Amazon Logo
  amazonLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  amazonSmileCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  amazonSmileText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#000000',
    lineHeight: 30,
  },
  amazonLabelText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#F59E0B',
    letterSpacing: 1.2,
  },

  // 8. Zomato Logo
  zomatoLogoText: {
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#EF4444',
    letterSpacing: -0.5,
  },

  // Generic & Image Logos
  cardCoverPhotoContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#161424',
  },
  cardCoverPhotoAmbient: {
    position: 'absolute',
    top: -12,
    left: -12,
    right: -12,
    bottom: -12,
    opacity: 0.45,
  },
  cardCoverPhoto: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardLogoOverlayWrap: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(10, 8, 20, 0.65)',
    maxWidth: '85%',
    maxHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  cardLogoOverlayImg: {
    width: 120,
    height: 40,
  },
  cardLogoImageContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  brandLogoImage: {
    width: '100%',
    height: '100%',
  },
  heroLogoImageContainer: {
    width: '100%',
    height: 75,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  heroLogoImage: {
    width: 180,
    height: 64,
    maxWidth: '90%',
    maxHeight: 64,
  },
  genericLogoWrap: {
    alignItems: 'center',
    gap: 6,
  },
  genericLogoText: {
    color: '#D1D5DB',
    fontSize: 11,
    fontWeight: '700',
  },

  // Loading & Empty
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingSub: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 12,
  },
  emptyContainer: {
    paddingVertical: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
  },
  resetBtn: {
    marginTop: 14,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#0A4BFF',
    borderRadius: 999,
    shadowColor: '#072E9E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 4,
  },
  resetBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  // Detail Modal Screen — Ticket / Boarding Pass Styles
  detailScreenContainer: {
    flex: 1,
    backgroundColor: '#33A1EE',
    width: '100%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 8,
  },
  detailCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeaderTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    paddingHorizontal: 10,
  },
  detailScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 86,
  },
  ticketCardShell: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    overflow: 'visible',
    shadowColor: '#0A4B9C',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
  ticketTopSection: {
    padding: 12,
    paddingBottom: 10,
  },
  ticketHeroImageWrap: {
    width: '100%',
    height: 176,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#1E293B',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  ticketHeroFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
  },
  ticketHeroTagPill: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  ticketHeroTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  ticketRouteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingHorizontal: 4,
    gap: 10,
  },
  ticketRouteOrigin: {
    color: '#0F172A',
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  ticketRouteConnector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ticketRouteDashedLine: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  ticketRouteDest: {
    color: '#0F172A',
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.3,
    maxWidth: 130,
    textAlign: 'right',
  },
  ticketValueBlock: {
    alignItems: 'center',
    marginTop: 8,
  },
  heroCardSubtitle: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 2,
  },
  heroAmountRowFocused: {
    backgroundColor: 'transparent',
  },
  heroAmountCurrency: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '900',
  },
  heroAmountTextInput: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '900',
    minWidth: 64,
    textAlign: 'center',
    paddingVertical: 0,
    paddingHorizontal: 2,
    margin: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', boxShadow: 'none' } as any) : {}),
  },
  heroAmountText: {
    color: '#0F172A',
    fontSize: 30,
    fontWeight: '900',
  },
  heroAmountErrorText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  detailDenomSection: {
    width: '100%',
    marginTop: 8,
    alignItems: 'center',
  },
  heroEditPencilWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  ticketPerforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    overflow: 'visible',
  },
  ticketNotchLeft: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
  },
  ticketNotchRight: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: -12,
  },
  ticketDashedDivider: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginHorizontal: 8,
  },
  ticketMiddleSection: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ticketTimingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  ticketBigStat: {
    color: '#0F172A',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  ticketSubStat: {
    color: '#64748B',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  ticketOldPtsText: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  ticketMidDurationWrap: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  ticketDurationText: {
    color: '#0A4BFF',
    fontSize: 11,
    fontWeight: '800',
  },
  ticketMetaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 10,
  },
  ticketMetaCol: {
    flex: 1,
    alignItems: 'center',
  },
  ticketMetaLabel: {
    color: '#94A3B8',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  ticketMetaValue: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  ticketInfoLinksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  ticketInfoLinkPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  ticketInfoLinkText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
  },
  ticketBarcodeSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    alignItems: 'center',
  },
  ticketBarcodeBarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    maxWidth: '100%',
  },
  ticketFlipStage: {
    position: 'relative',
    width: '100%',
  },
  ticketBackShell: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    overflow: 'visible',
    shadowColor: '#0A4B9C',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
    justifyContent: 'space-between',
  },
  ticketBackTopSection: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
  },
  ticketBackHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 0,
  },
  ticketBackTitleWrap: {
    flex: 1,
  },
  ticketBackBrandEyebrow: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  ticketBackTitle: {
    color: '#0F172A',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  ticketBackScroll: {
    flex: 1,
  },
  ticketBackScrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  ticketBackStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  ticketBackStepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  ticketBackStepNum: {
    color: '#0A4BFF',
    fontSize: 12,
    fontWeight: '800',
  },
  ticketBackStepText: {
    flex: 1,
    color: '#334155',
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 20,
  },
  ticketBackFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
  },
  ticketBackFooterMeta: {
    flex: 1,
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  ticketBackDoneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#0F172A',
  },
  ticketBackDoneText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  ticketBottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 10,
  },
  ticketDockIconBtn: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#121318',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketDockMainBtn: {
    flex: 1,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 5,
    paddingRight: 20,
    gap: 12,
    overflow: 'hidden',
  },
  ticketDockBadge: {
    width: 60,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  ticketDockMainText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  ticketDockChevrons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 2,
  },

  // Denom popout
  denomPickerWrap: {
    marginTop: 16,
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  denomPickerTitle: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
  denomPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  denomPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  denomPillActive: {
    backgroundColor: '#7C3AED',
  },
  denomPillText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '700',
  },
  denomPillTextActive: {
    color: '#FFFFFF',
  },

  // Points Offer Section
  pointsOfferSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  pointsPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pointsOldText: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.35)',
    textDecorationLine: 'line-through',
    includeFontPadding: false,
  },
  pointsNewText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    includeFontPadding: false,
  },
  pointsOfferBadge: {
    fontSize: 12,
    fontWeight: '900',
    color: '#EC4899',
    letterSpacing: 1,
    marginTop: 4,
  },

  // Primary Action Button
  primaryRedeemBtn: {
    backgroundColor: '#5046E5',
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  primaryRedeemBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  // 3 Info Feature Tiles
  infoTilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  infoTile: {
    flex: 1,
    backgroundColor: '#141322',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  infoTileIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  infoTileLabel: {
    color: '#8E8A9F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  infoTileValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Detail Links
  detailLinksContainer: {
    backgroundColor: '#141322',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  detailLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  detailLinkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailLinkIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLinkText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  detailLinkDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },

  // Confirm Modal
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  confirmSheetWrap: {
    width: '100%',
    maxWidth: 420,
  },
  confirmSheetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#0A4B9C',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 16,
  },
  confirmPointsTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0F172A',
  },
  confirmSubtitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
    marginTop: 4,
    marginBottom: 20,
  },
  confirmShieldBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  shieldIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  confirmShieldText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  redeemErrorText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  confirmRedeemNowBtn: {
    backgroundColor: '#0A4BFF',
    width: '100%',
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0A4BFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  confirmRedeemNowText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  // Success Screen
  successScreenContainer: {
    flex: 1,
    backgroundColor: '#33A1EE',
    width: '100%',
  },
  successStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: 14,
  },
  successSubHeader: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  successMainHeader: {
    color: '#0F172A',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginBottom: 4,
    textAlign: 'center',
  },
  successTimestamp: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  successHeroCard: {
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  successCardWorth: {
    color: '#0F172A',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 2,
  },

  // Credentials Card
  credentialsCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  credentialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  credentialLabel: {
    color: '#64748B',
    fontSize: 12.5,
    fontWeight: '600',
  },
  credentialValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  credentialValue: {
    color: '#0F172A',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  copyBtn: {
    padding: 5,
  },
  credentialDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 9,
  },

  // Share button
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 8,
    marginBottom: 14,
  },
  shareBtnText: {
    color: '#0A4BFF',
    fontSize: 13.5,
    fontWeight: '700',
  },

  // Bottom Sheet Modal matching Image 2
  bottomSheetOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  blurBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.50)',
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      } as any)
      : {}),
  },

  // Nested overlay sheets (inside detail / success screen modals)
  nestedSheetOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  slidingSheetWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 10,
    pointerEvents: 'box-none',
  },
  nestedConfirmOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  denomPickerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  denomPickerLimitBadge: {
    color: '#A78BFA',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.3)',
  },
  customPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  customPillBtnText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  customAmountModalCard: {
    backgroundColor: '#13111F',
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    paddingHorizontal: 22,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    maxHeight: '90%',
  },
  customAmountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  customAmountTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  customAmountSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B182B',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 10,
  },
  customCurrencySymbol: {
    color: '#A78BFA',
    fontSize: 32,
    fontWeight: '800',
    marginRight: 6,
  },
  customTextInput: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    minWidth: 120,
    textAlign: 'center',
    outlineStyle: 'none' as any,
  },
  customErrorText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  quickStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  stepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#201D33',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  stepBtnText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '700',
  },
  presetPillsLabel: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  customPresetPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 4,
  },
  customPresetPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  customPresetPillActive: {
    backgroundColor: '#0A4BFF',
    borderColor: '#0A4BFF',
  },
  customPresetPillText: {
    color: '#334155',
    fontSize: 12.5,
    fontWeight: '700',
  },
  customPresetPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  pointsPreviewCard: {
    backgroundColor: '#191629',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
    marginBottom: 16,
  },
  pointsPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  pointsPreviewLabel: {
    color: '#9CA3AF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  pointsPreviewPoints: {
    color: '#34D399',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  originalPtsWrap: {
    alignItems: 'flex-end',
  },
  originalPtsLabel: {
    color: '#6B7280',
    fontSize: 10,
    fontWeight: '600',
  },
  originalPtsCrossed: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  pointsSavingBadge: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: '700',
  },
  applyCustomAmountBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 24,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  applyCustomAmountBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  infoSheetCard: {
    backgroundColor: 'rgba(14, 52, 98, 0.72)',
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 36 : (Platform.OS === 'android' ? 36 : 24),
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(186, 226, 255, 0.38)',
    maxHeight: '92%',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#041A36',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.32,
    shadowRadius: 20,
    elevation: 10,
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(24px) saturate(150%)',
        WebkitBackdropFilter: 'blur(24px) saturate(150%)',
      } as any)
      : {}),
  },
  infoPillHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 14,
  },
  infoSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  infoSheetTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
    textShadowColor: 'rgba(4, 20, 44, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  infoCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoListScroll: {
    width: '100%',
    flexGrow: 0,
  },
  infoListContent: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  infoStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  stepContentText: {
    flex: 1,
    marginLeft: 12,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 20.5,
    textShadowColor: 'rgba(8, 48, 96, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  withdrawBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  withdrawSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  withdrawHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  withdrawTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
  },
  withdrawSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 14,
  },
  withdrawQuickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  withdrawQuickChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  withdrawQuickChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  withdrawInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  withdrawInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  withdrawEqText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0369A1',
    marginLeft: 8,
  },
  withdrawErrorText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 10,
  },
  withdrawSuccessText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 10,
  },
  withdrawActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  withdrawConfirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  withdrawConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  withdrawCancelBtn: {
    paddingHorizontal: 18,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  withdrawCancelText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#334155',
  },
});
