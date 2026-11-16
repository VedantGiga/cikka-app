/* ── CIKKA MALL TYPES, REWARD HELPERS & MERCHANDISING CONTENT ──
 * Products are never hard-coded here: the catalog comes from GET /api/mall/products
 * (see services/mallService.ts and hooks/useMallProducts.ts). */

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

/* ── HELPER: CIKKA PLATFORM REWARDS & CI POINTS ENGINE ──
 * RULES:
 * 1. ZERO Cashback on Rewards Store Redemptions (strictly points burn).
 * 2. Rewards (Cashback & CI Points) are ONLY offered on Cikka Pay Bill Payments & Cikka Mall purchases.
 */
export const getCIPointsForPrice = (price: number, qty = 1): string => {
  const total = (price || 0) * (qty || 1);
  let rate = 0.42;
  if (total >= 100000) {
    rate = 0.48;
  } else if (total >= 40000) {
    rate = 0.46;
  } else if (total >= 15000) {
    rate = 0.44;
  }
  const pts = Math.round(total * rate);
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

export const getCashbackForPrice = (price: number, qty = 1, isSpecialSeller = false): number => {
  const total = (price || 0) * (qty || 1);
  if (total <= 0) return 0;

  let baseCashback = 2;
  if (total <= 100) {
    baseCashback = 2;
  } else if (total <= 500) {
    baseCashback = 7;
  } else if (total <= 2000) {
    baseCashback = 12;
  } else if (total <= 5000) {
    baseCashback = 21;
  } else {
    baseCashback = 30;
  }

  return isSpecialSeller ? baseCashback * 2 : baseCashback;
};

export const getCIPointsForBillPayment = (amount: number, category: 'credit_card' | 'utility' = 'credit_card'): number => {
  const { calculateClientCikkaPayRewards } = require('@/constants/cikkaPayRewards');
  return calculateClientCikkaPayRewards(amount, category).ciPoints;
};

export const getCashbackForBillPayment = (amount: number, category: 'credit_card' | 'utility' = 'credit_card'): number => {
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
    sub: '25% off · Ends Sunday',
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
    sub: '10X Points · Extra 5% off',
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
    discount: 'UP TO 45% OFF',
    topBgColor: '#F5EBE1',
    bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 400),
  },
  {
    id: 'Fashion',
    name: 'Fashion',
    label: 'Fashion',
    discount: 'UP TO 55% OFF',
    topBgColor: '#E8EEF8',
    bottomImage: '',
    isSplit: true,
    splitLeftImage: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80', 300),
    splitRightImage: optimizeImageUrl('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80', 300),
  },
  {
    id: 'Bags',
    name: 'Bags',
    label: 'Bags',
    discount: 'UP TO 35% OFF',
    topBgColor: '#E2ECE4',
    bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 400),
    titleColor: '#7C3AED',
  },
  {
    id: 'Shoeswear',
    name: 'Shoes',
    label: 'Shoes',
    discount: 'UP TO 50% OFF',
    topBgColor: '#FDF2F4',
    bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 400),
  },
];

/* ── CIRCULAR BRANDS ── */
export const SEARCH_BRANDS: SearchBrandItem[] = [
  { id: 'Apple', name: 'Apple', type: 'apple' },
  { id: 'Nike', name: 'Nike', type: 'nike' },
  { id: 'Sony', name: 'Sony', type: 'sony' },
  { id: 'Zara', name: 'AERAA', type: 'zara' },
  { id: 'Ray-Ban', name: 'Ray-Ban', type: 'rayban' },
  { id: 'Samsung', name: 'Samsung', type: 'samsung' },
  { id: 'Dyson', name: 'Dyson', type: 'dyson' },
  { id: 'Louis Vuitton', name: 'Louis Vuitton', type: 'lv' },
];

/* ── 1. BEAUTY CURATED STRIPE (SPECIAL SELLERS: NYKAA, SEPHORA, MAC) ── */
export const BEAUTY_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'bb0',
    name: 'Nykaa',
    category: 'Beauty',
    reward: 'REWARDS UPTO 32%',
    overlayTitle: 'NYKAA',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 450),
  },
  {
    id: 'bb1',
    name: 'Sephora',
    category: 'Beauty',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'SEPHORA',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80', 450),
  },
  {
    id: 'bb2',
    name: 'MAC',
    category: 'Beauty',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'M · A · C',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=80', 450),
  },
];

/* ── 2. FASHION CURATED STRIPE (SPECIAL SELLERS: AERAA, H&M, LEVI'S) ── */
export const FASHION_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'fb1',
    name: 'AERAA',
    category: 'Fashion',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'AERAA',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80', 450),
  },
  {
    id: 'fb2',
    name: 'H&M',
    category: 'Fashion',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'H & M',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80', 450),
  },
  {
    id: 'fb3',
    name: "Levi's",
    category: 'Fashion',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: "LEVI'S",
    image: optimizeImageUrl('https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80', 450),
  },
];

/* ── 3. BAGS CURATED STRIPE (SPECIAL SELLERS: LOUIS VUITTON, PRADA, COACH) ── */
export const BAG_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'bagb1',
    name: 'Louis Vuitton',
    category: 'Bags',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'LOUIS VUITTON',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
  },
  {
    id: 'bagb2',
    name: 'Prada',
    category: 'Bags',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'PRADA',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80', 450),
  },
  {
    id: 'bagb3',
    name: 'Coach',
    category: 'Bags',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'COACH',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80', 450),
  },
];

/* ── 4. SHOESWEAR CURATED STRIPE (SPECIAL SELLERS: NIKE, JORDAN, PUMA) ── */
export const SHOES_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'sb1',
    name: 'Nike',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'NIKE',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
  },
  {
    id: 'sb2',
    name: 'Jordan',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'JORDAN',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
  },
  {
    id: 'sb3',
    name: 'Puma',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'PUMA',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80', 450),
  },
];

/* ── 5. PERFUMES CURATED STRIPE (SPECIAL SELLERS: DIOR, TOM FORD, CHANEL) ── */
export const PERFUME_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'pb1',
    name: 'Dior',
    category: 'Perfume',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'DIOR',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80', 450),
  },
  {
    id: 'pb2',
    name: 'Tom Ford',
    category: 'Perfume',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'TOM FORD',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 450),
  },
  {
    id: 'pb3',
    name: 'Chanel',
    category: 'Perfume',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'CHANEL',
    image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
  },
];
