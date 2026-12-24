/* ── CIKKA MALL CATALOG DATA SERVICE & OPTIMIZED CONSTANTS ── */
import { getRewardsConfig } from '@/services/rewardsConfig';
import {
  CI_POINTS_PER_RUPEE,
  NORMAL_SELLER_COMMISSION_RATE,
  SPECIAL_SELLER_COMMISSION_RATE,
  calculateRewardProductPoints,
  calculatePointsPurchasingPower,
  calculatePointsBoostPercentage,
} from '@/constants/rewards';

export interface MallProduct {
  id: string;
  title: string;
  brand: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews?: number;
  multiplier?: number;
  image: string;
  images?: string[];
  description?: string;
  specs?: string[];
  colors?: string[];
  sizes?: string[];
  sale?: boolean;
  isSpecialSeller?: boolean;
  sellerBusinessCategory?: string | null;
  /** Seller's Return / Exchange / Non-returnable policy for this SKU (see constants/returnPolicy). */
  returnPolicy?: string | null;
  /** Units in stock (live products only) — caps the quantity picker. */
  stockQty?: number;
  /**
   * Backend ProductVariant rows (live products only). Used to send the real `variantId`
   * for the selected size/colour; prices always come from POST /mall/quote.
   */
  variants?: MallProductVariant[];
}

export interface MallProductVariant {
  id: string;
  typeName: string;
  value: string;
}

export interface CuratedBrandPartner {
  id: string;
  name: string;
  category: string;
  reward: string;
  overlayTitle: string;
  image: string;
}

export interface CuratedEssentialItem {
  id: string;
  rewardBadge: string;
  brand: string;
  title: string;
  price: number;
  ciText: string;
  image: string;
  rating: number;
  category: string;
}

export interface CategoryPillItem {
  id: string;
  name: string;
  label: string;
  discount: string;
  topBgColor: string;
  bottomImage: string;
  imageSource?: any;
  isSplit?: boolean;
  splitLeftImage?: string;
  splitRightImage?: string;
  titleColor?: string;
}

export interface SearchBrandItem {
  id: string;
  name: string;
  type: 'apple' | 'nike' | 'sony' | 'zara' | 'rayban' | 'samsung' | 'dyson' | 'lv';
}

/**
 * Optimizes remote Unsplash image URLs to lightweight mobile dimensions (w=450, q=75).
 * Drastically reduces memory usage and eliminates UI thread decode lag.
 */
export const optimizeImageUrl = (url?: string, width = 450, quality = 75): string => {
  if (!url) return '';
  if (url.includes('images.unsplash.com')) {
    return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
  }
  return url;
};

/* ── SEARCH AUTO-TICKER PHRASES ── */
export const MALL_SMART_SEARCH_ITEMS = [
  'style...',
  'trends...',
  'brands...',
  'categories...',
  'points...',
  'fashion...',
  'products...',
  'electronics...',
  'sneakers...',
  'luxury...',
  'watches...',
];

/* ── 18 CORE MALL PRODUCTS ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const MALL_PRODUCTS: MallProduct[] = [];

export const SPECIAL_SELLER_BRANDS = new Set(['aeraa', 'zara']);

export const isSpecialSellerBrand = (brand?: string | null): boolean => {
  if (!brand) return false;
  const b = brand.trim().toLowerCase();
  return b.includes('aeraa') || b.includes('zara');
};

export const isSpecialSellerProduct = (
  product?: { brand?: string; title?: string; name?: string; isSpecialSeller?: boolean } | null
): boolean => {
  if (!product) return false;
  if (product.isSpecialSeller === true) return true;
  if (isSpecialSellerBrand(product.brand)) return true;
  const name = String(product.title || product.name || '').trim().toLowerCase();
  if (name.includes('aeraa') || name.includes('zara')) return true;
  return false;
};

export const getSpecialSellerBgColor = (brand?: string | null, isSpecialSeller?: boolean): string => {
  if (isSpecialSeller || isSpecialSellerBrand(brand)) {
    return '#DBEAFE'; // Special Seller assigned luxury sky tint
  }
  return '#ffffff'; // Normal sellers: pure white background
};

/* ── HELPER: CIKKA PLATFORM REWARDS & CI POINTS ENGINE ──
 * RULES:
 * 1. ZERO Cashback on Rewards Store Redemptions (strictly points burn).
 * 2. Rewards (Cashback & CI Points) are ONLY offered on Cikka Pay Bill Payments & Cikka Mall purchases.
 * 3. Invariant: 6 CI Points = ₹1 (CI_POINTS_PER_RUPEE = 6).
 *    - Normal Seller: Cikka Commission = 22% of Net Base, Buyer Reward Rate (r) = 8.5% of GSV.
 *      Reward (INR) = GSV * 0.085 -> CI Points = (GSV * 0.085) * 6 = GSV * 0.51.
 *      (e.g., ₹3,899 GSV -> ₹331.42 reward -> 1,988 CI Points).
 *    - Special Seller (e.g. AERAA): Committed 25% reward:
 *      Reward (INR) = price * 0.25 -> CI Points = (price * 0.25) * 6 = price * 1.5.
 */
// Re-export canonical values
export {
  NORMAL_SELLER_COMMISSION_RATE,
  SPECIAL_SELLER_COMMISSION_RATE,
  calculateRewardProductPoints,
  calculatePointsPurchasingPower,
  calculatePointsBoostPercentage,
};

export const NORMAL_SELLER_BUYER_REWARD_RATE = 0.085; // 8.5% of GSV (Gross Selling Price)

export const getCommissionRateForProduct = (
  product?: { brand?: string; title?: string; name?: string; isSpecialSeller?: boolean } | null
): number => {
  return isSpecialSellerProduct(product)
    ? SPECIAL_SELLER_COMMISSION_RATE
    : NORMAL_SELLER_COMMISSION_RATE;
};

/**
 * Dual Calculator Mode 1 for product points redemption:
 * P = ceil( 6 * (1 - c) * V )
 * Special seller (42% comm): 3,480 pts on ₹1,000 (saves 42% pts).
 * Normal seller (22% comm): 4,680 pts on ₹1,000 (saves 22% pts).
 */
export const getRedemptionPointsForPrice = (
  price: number,
  isSpecialOrProduct?: boolean | { brand?: string; title?: string; name?: string; isSpecialSeller?: boolean } | null
): number => {
  const isSpecial = typeof isSpecialOrProduct === 'boolean'
    ? isSpecialOrProduct
    : isSpecialSellerProduct(isSpecialOrProduct);
  const commRate = isSpecial ? SPECIAL_SELLER_COMMISSION_RATE : NORMAL_SELLER_COMMISSION_RATE;
  return calculateRewardProductPoints(price, commRate);
};

/**
 * CI Points a buyer earns on a Cikka Mall purchase.
 * Rates come from the Founder Note dashboard (see services/rewardsConfig.ts);
 * built-in defaults are 8.5% normal / 25% special of GSV, at 6 CI Points = ₹1.
 */
export const getCIPointsForPrice = (
  price: number,
  qty = 1,
  isSpecialOrPercent: boolean | number = false,
  brand?: string | null
): string => {
  const total = (price || 0) * (qty || 1);
  if (total <= 0) return '0';

  const cfg = getRewardsConfig();
  if (!cfg.mall.enabled) return '0';

  const isSpecial =
    isSpecialOrPercent === true ||
    isSpecialOrPercent === 25 ||
    (typeof brand === 'string' && isSpecialSellerBrand(brand));

  const ratePercent = isSpecial
    ? cfg.mall.rewardRatePercent.special
    : typeof isSpecialOrPercent === 'number' && isSpecialOrPercent > 0
      ? isSpecialOrPercent
      : cfg.mall.rewardRatePercent.normal;

  const rewardRupees = Math.round((total * (ratePercent / 100) + Number.EPSILON) * 100) / 100;
  const pts = Math.floor(rewardRupees * (CI_POINTS_PER_RUPEE || 6));
  return pts.toLocaleString('en-IN');
};

export const getProductDiscount = (id: string, title?: string): number => {
  const discounts = [35, 40, 25, 35, 30, 50, 35, 20, 40, 35, 35, 25, 30, 50, 35];
  const str = String(id || title || '');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33 + str.charCodeAt(i)) >>> 0;
  }
  return discounts[hash % discounts.length];
};

/** Cikka Mall cashback: slab by order value (dashboard-managed), × multiplier for special sellers. */
export const getCashbackForPrice = (price: number, qty = 1, isSpecialSeller = false): number => {
  const total = (price || 0) * (qty || 1);
  if (total <= 0) return 0;

  const cfg = getRewardsConfig();
  if (!cfg.mall.enabled) return 0;

  const slabs = cfg.mall.cashbackSlabs;
  let slab = slabs[0];
  for (const s of slabs) if (total >= s.min) slab = s;
  const base = slab?.cashbackDefault ?? 0;

  const amount = isSpecialSeller ? base * cfg.mall.specialSellerCashbackMultiplier : base;
  return Math.round(amount * 100) / 100;
};

export const getCIPointsForBillPayment = (
  amount: number,
  category: 'credit_card' | 'utility' = 'credit_card'
): number => {
  const { calculateClientCikkaPayRewards } = require('@/constants/cikkaPayRewards');
  return calculateClientCikkaPayRewards(amount, category).ciPoints;
};

export const getCashbackForBillPayment = (
  amount: number,
  category: 'credit_card' | 'utility' = 'credit_card'
): number => {
  const { calculateClientCikkaPayRewards } = require('@/constants/cikkaPayRewards');
  return calculateClientCikkaPayRewards(amount, category).cashback;
};

/* ── 5 HERO AD BANNERS ── */
export const BANNERS = [
  {
    id: 'Watch',
    badge: '✦ PRESTIGE TIMEPIECES',
    title1: 'Time is the',
    titleAccent: 'Rarest Luxury.',
    cta: 'Shop Collection →',
    sub: '25% Rewards · Ends Sunday',
    gradientColors: ['#3A3C40', '#25272A'] as const,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80', 600),
    accentColor: '#EAB308',
    ctaBgColor: '#EAB308',
    ctaTextColor: '#000000',
    badgeBorderColor: 'rgba(234, 179, 8, 0.45)',
    badgeTextColor: '#EAB308',
  },
  {
    id: 'Shoeswear',
    badge: '♦ LIMITED DROP',
    title1: 'Just ',
    titleAccent: 'Do It.',
    cta: 'Grab the Drop →',
    sub: 'Only 48 left · 5X CI Points',
    gradientColors: ['#3A0404', '#150101'] as const,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 600),
    accentColor: '#EF4444',
    ctaBgColor: '#EF4444',
    ctaTextColor: '#FFFFFF',
    badgeBorderColor: 'rgba(239, 68, 68, 0.5)',
    badgeTextColor: '#EF4444',
  },
  {
    id: 'Electronics',
    badge: '⬡ NEW ARRIVAL',
    title1: 'iPhone 16 Pro.',
    titleAccent: 'Titanium.',
    cta: 'Shop Now →',
    sub: '10X Points · Extra 5% Rewards',
    gradientColors: ['#0A1224', '#02050D'] as const,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80', 600),
    accentColor: '#38BDF8',
    ctaBgColor: '#38BDF8',
    ctaTextColor: '#02050D',
    badgeBorderColor: 'rgba(56, 189, 248, 0.5)',
    badgeTextColor: '#38BDF8',
  },
  {
    id: 'Cosmetic',
    badge: '◇ NOIR BEAUTY',
    title1: 'Sensory Elegance. ',
    titleAccent: 'Glow.',
    cta: 'Explore Beauty →',
    sub: 'Free Gift with purchase',
    gradientColors: ['#2C051D', '#0F020A'] as const,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 600),
    accentColor: '#F472B6',
    ctaBgColor: '#F472B6',
    ctaTextColor: '#0F020A',
    badgeBorderColor: 'rgba(244, 114, 182, 0.5)',
    badgeTextColor: '#F472B6',
  },
  {
    id: 'Fashion',
    badge: '✦ LUXURY EDIT',
    title1: 'Curated Trends. ',
    titleAccent: 'Elevate.',
    cta: 'Discover Collection →',
    sub: 'Exclusive access for members',
    gradientColors: ['#1C0B35', '#0A0315'] as const,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80', 600),
    accentColor: '#A78BFA',
    ctaBgColor: '#A78BFA',
    ctaTextColor: '#0A0315',
    badgeBorderColor: 'rgba(167, 139, 250, 0.5)',
    badgeTextColor: '#A78BFA',
  },
];

/* ── 4 LUXURY PILL CATEGORIES ── */
export const CATEGORY_ITEMS: CategoryPillItem[] = [
  {
    id: 'Cosmetic',
    name: 'Cosmetics',
    label: 'Cosmetics',
    discount: 'UP TO 45% REWARDS',
    topBgColor: '#F5F5F7',
    bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 400),
    imageSource: require('../../assets/mall-categories/cosmetics.jpg'),
  },
  {
    id: 'Fashion',
    name: 'Fashion',
    label: 'Fashion',
    discount: 'UP TO 55% REWARDS',
    topBgColor: '#F5F5F7',
    bottomImage: '',
    imageSource: require('../../assets/mall-categories/fashion.jpg'),
    isSplit: true,
    splitLeftImage: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80', 300),
    splitRightImage: optimizeImageUrl('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80', 300),
  },
  {
    id: 'Bags',
    name: 'Bags',
    label: 'Bags',
    discount: 'UP TO 35% REWARDS',
    topBgColor: '#F5F5F7',
    bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 400),
    imageSource: require('../../assets/mall-categories/bags.jpg'),
    titleColor: '#7C3AED',
  },
  {
    id: 'Shoeswear',
    name: 'Shoes',
    label: 'Shoes',
    discount: 'UP TO 50% REWARDS',
    topBgColor: '#F5F5F7',
    bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 400),
    imageSource: require('../../assets/mall-categories/shoes.jpg'),
  },
];

/* ── CIRCULAR BRANDS ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const SEARCH_BRANDS: SearchBrandItem[] = [];

/* ── TRENDING PRODUCTS ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const TRENDING_PRODUCTS: MallProduct[] = [];

/* ── TRENDY PICKS CAROUSEL ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const TRENDY_PICKS: any[] = [];

/* ── 1. BEAUTY CURATED STRIPE (SPECIAL SELLERS: NYKAA, SEPHORA, MAC) ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const BEAUTY_BRANDS: CuratedBrandPartner[] = [];

/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const BEAUTY_ESSENTIALS: CuratedEssentialItem[] = [];

/* ── 2. FASHION CURATED STRIPE (SPECIAL SELLERS: AERAA, H&M, LEVI'S) ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const FASHION_BRANDS: CuratedBrandPartner[] = [];

/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const FASHION_ESSENTIALS: CuratedEssentialItem[] = [];

/* ── 3. BAGS CURATED STRIPE (SPECIAL SELLERS: LOUIS VUITTON, PRADA, COACH) ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const BAG_BRANDS: CuratedBrandPartner[] = [];

/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const BAG_ESSENTIALS: CuratedEssentialItem[] = [];

/* ── 4. SHOESWEAR CURATED STRIPE (SPECIAL SELLERS: NIKE, JORDAN, PUMA) ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const SHOES_BRANDS: CuratedBrandPartner[] = [];

/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const SHOES_ESSENTIALS: CuratedEssentialItem[] = [];

/* ── 5. PERFUMES CURATED STRIPE (SPECIAL SELLERS: DIOR, TOM FORD, CHANEL) ── */
/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const PERFUME_BRANDS: CuratedBrandPartner[] = [];

/** Intentionally empty: no hard-coded demo data. The Mall shows live seller products only. */
export const PERFUME_ESSENTIALS: CuratedEssentialItem[] = [];
