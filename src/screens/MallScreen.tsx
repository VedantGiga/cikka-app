import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Dimensions,
  Image,
  Animated,
  Platform,
  StatusBar,
  Modal,
  Share,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Line, Circle, Polyline, Rect } from 'react-native-svg';

const { width: SCREEN_W } = Dimensions.get('window');

/* ── 18 PRODUCTS CATALOG (EXACT MATCH FROM ALL V.1.0.0. HTML WHITE.HTML) ── */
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
  specs?: string[];
  colors?: string[];
  sizes?: string[];
  sale?: boolean;
}

export const MALL_PRODUCTS: MallProduct[] = [
  {
    id: 'p1',
    title: 'Volta Pro Wireless Headphones',
    brand: 'Volta Audio',
    category: 'Electronics',
    price: 24999,
    rating: 4.9,
    reviews: 1420,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    specs: ['Active Noise Cancelling', '40h Battery Life', 'Lossless Spatial Audio'],
    colors: ['Obsidian Black', 'Silver Grey'],
    sizes: ['Standard'],
  },
  {
    id: 'p2',
    title: 'Prestige Automatic Chronograph 42mm',
    brand: 'Prestige Timepieces',
    category: 'Fashion',
    price: 185000,
    rating: 5.0,
    reviews: 320,
    multiplier: 15,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    specs: ['Swiss Movement', 'Sapphire Crystal', '100m Water Resistant'],
    colors: ['Silver & Blue'],
    sizes: ['42mm'],
  },
  {
    id: 'p3',
    title: 'Noir Velvet Parfum 100ml',
    brand: 'Noir Beauty',
    category: 'Cosmetic',
    price: 12500,
    rating: 4.8,
    reviews: 890,
    multiplier: 8,
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
    specs: ['French Essential Oils', '12h Long Lasting'],
    colors: ['Default'],
    sizes: ['100ml'],
  },
  {
    id: 'p4',
    title: 'Aura Precision Coffee Maker',
    brand: 'Aura Home',
    category: 'Retail',
    price: 18900,
    rating: 4.7,
    reviews: 540,
    multiplier: 6,
    image: 'https://images.unsplash.com/photo-1517668808822-9eaa03afd2af?w=800&q=80',
    specs: ['Italian Pump 15 Bar', 'Precision Temp Control'],
    colors: ['Matte Black'],
    sizes: ['Standard'],
  },
  {
    id: 'p5',
    title: 'iPhone 16 Pro Max 256GB',
    brand: 'Apple',
    category: 'Electronics',
    price: 144900,
    rating: 4.9,
    reviews: 3210,
    multiplier: 12,
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=80',
    specs: ['Titanium Frame', 'A18 Pro Chip'],
    colors: ['Natural Titanium'],
    sizes: ['256GB'],
  },
  {
    id: 'p6',
    title: 'Air Max Limited Edition 2025',
    brand: 'Nike',
    category: 'Shoeswear',
    price: 16995,
    rating: 4.8,
    reviews: 980,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    specs: ['Max Air Cushioning', 'Breathable Mesh'],
    colors: ['Crimson Red'],
    sizes: ['UK 9'],
  },
  {
    id: 'p7',
    title: 'Radiant Silk Hydrating Serum',
    brand: 'Science Beauty',
    category: 'Cosmetic',
    price: 8400,
    rating: 4.9,
    reviews: 760,
    multiplier: 5,
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&q=80',
    specs: ['Hyaluronic Acid 3%', 'Dermatologist Tested'],
    colors: ['Default'],
    sizes: ['50ml'],
  },
  {
    id: 'p8',
    title: 'Acoustic Pro Soundbar 300W',
    brand: 'Sony',
    category: 'Electronics',
    price: 34990,
    rating: 4.8,
    reviews: 1100,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&q=80',
    specs: ['Dolby Atmos', 'Wireless Subwoofer'],
    colors: ['Obsidian Black'],
    sizes: ['300W'],
  },
  {
    id: 'p9',
    title: 'MacBook Pro 16" M4 Max',
    brand: 'Apple',
    category: 'Electronics',
    price: 349900,
    rating: 5.0,
    reviews: 450,
    multiplier: 15,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
    specs: ['M4 Max Chip', '36GB RAM', 'Liquid Retina XDR'],
    colors: ['Space Black'],
    sizes: ['1TB'],
  },
  {
    id: 'p10',
    title: 'Oyster Perpetual Datejust 36',
    brand: 'Rolex',
    category: 'Fashion',
    price: 780000,
    rating: 5.0,
    reviews: 190,
    multiplier: 20,
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
    specs: ['Oystersteel & Gold', 'Fluted Bezel'],
    colors: ['Silver & Gold'],
    sizes: ['36mm'],
  },
  {
    id: 'p11',
    title: 'Signature Leather Weekender Bag',
    brand: 'Zara Luxe',
    category: 'Bags',
    price: 28500,
    rating: 4.7,
    reviews: 620,
    multiplier: 8,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
    specs: ['Full Grain Leather', 'Brass Hardware'],
    colors: ['Cognac Brown'],
    sizes: ['Large'],
  },
  {
    id: 'p12',
    title: 'Pure Gold 24K Diamond Ring',
    brand: 'FineJewel',
    category: 'Fashion',
    price: 145000,
    rating: 4.9,
    reviews: 280,
    multiplier: 18,
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80',
    specs: ['24K Yellow Gold', 'VVS Diamond Solitaire'],
    colors: ['Gold'],
    sizes: ['Standard'],
  },
  {
    id: 'p13',
    title: 'Velvet Liquid Matte Lipstick Set',
    brand: 'Noir Beauty',
    category: 'Cosmetic',
    price: 6450,
    rating: 4.8,
    reviews: 1400,
    multiplier: 6,
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80',
    specs: ['16h Transfer Proof', 'Hydrating Vitamin E'],
    colors: ['Nude Edition'],
    sizes: ['Set of 5'],
  },
  {
    id: 'p14',
    title: 'Galaxy Z Fold6 5G 512GB',
    brand: 'Samsung',
    category: 'Electronics',
    price: 164999,
    rating: 4.8,
    reviews: 880,
    multiplier: 12,
    image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&q=80',
    specs: ['Foldable Dynamic AMOLED', 'Snapdragon 8 Gen 3'],
    colors: ['Crafted Black'],
    sizes: ['512GB'],
  },
  {
    id: 'p15',
    title: 'Denim Heritage Trucker Jacket',
    brand: "Levi's",
    category: 'Fashion',
    price: 12990,
    rating: 4.7,
    reviews: 1050,
    multiplier: 7,
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80',
    specs: ['100% Cotton Denim', 'Reinforced Stitching'],
    colors: ['Vintage Blue'],
    sizes: ['M', 'L'],
  },
  {
    id: 'p16',
    title: 'Dyson Airwrap Multi-Styler',
    brand: 'Dyson',
    category: 'Cosmetic',
    price: 49900,
    rating: 4.9,
    reviews: 2100,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
    specs: ['Coanda Air Styling', 'No Extreme Heat Damage'],
    colors: ['Strawberry Bronze'],
    sizes: ['Complete Long'],
  },
  {
    id: 'p17',
    title: 'Aviator Classic Gold Sunglasses',
    brand: 'Ray-Ban',
    category: 'Fashion',
    price: 14290,
    rating: 4.8,
    reviews: 1670,
    multiplier: 8,
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
    specs: ['G-15 Polarized Lenses', 'Arista Gold Frame'],
    colors: ['Gold / Green'],
    sizes: ['Standard 58mm'],
  },
  {
    id: 'p18',
    title: 'Nitro Pro Marathon Sneakers',
    brand: 'Puma',
    category: 'Shoeswear',
    price: 14999,
    rating: 4.8,
    reviews: 520,
    multiplier: 9,
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80',
    specs: ['Nitro Foam Midsole', 'Pumagrip Rubber'],
    colors: ['Electric Blue'],
    sizes: ['UK 9'],
  },
];

/* ── HELPER: CI POINTS CALCULATION (EXACT FORMULA FROM HTML) ── */
export const getCIPointsForPrice = (price: number, qty = 1): string => {
  const total = (price || 0) * (qty || 1);
  let rate = 0.42;
  if (total >= 100000) {
    rate = 0.48;
  } else if (total >= 40000) {
    rate = 0.46;
  } else if (total >= 15000) {
    rate = 0.44;
  } else {
    rate = 0.42;
  }
  const pts = Math.round(total * rate);
  return pts.toLocaleString('en-IN');
};

/* ── 5 HERO AD BANNERS (EXACT FROM HTML) ── */
const BANNERS = [
  {
    id: 'Watch',
    label: '✦ PRESTIGE TIMEPIECES',
    labelColor: '#D4AF37',
    labelBg: 'rgba(212,175,55,0.2)',
    labelBorder: 'rgba(212,175,55,0.5)',
    title: 'Time is the',
    titleAccent: 'Rarest Luxury.',
    accentColor: '#D4AF37',
    cta: 'Shop Collection →',
    ctaBg: '#D4AF37',
    ctaText: '#0a0a0f',
    sub: '25% off · Ends Sunday',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=85&fit=crop',
    gradientColors: ['rgba(0,0,0,0.88)', 'rgba(0,0,0,0.3)', 'transparent'] as const,
  },
  {
    id: 'Electronics',
    label: '⬡ NEW ARRIVAL',
    labelColor: '#60a5fa',
    labelBg: 'rgba(59,130,246,0.2)',
    labelBorder: 'rgba(59,130,246,0.5)',
    title: 'iPhone 16 Pro.',
    titleAccent: 'Forged in Titanium.',
    accentColor: '#60a5fa',
    cta: 'Buy Now →',
    ctaBg: '#3b82f6',
    ctaText: '#ffffff',
    sub: 'EMI from ₹5,999/mo · 10X Points',
    image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&q=85&fit=crop',
    gradientColors: ['rgba(0,0,20,0.95)', 'rgba(0,0,20,0.4)', 'transparent'] as const,
  },
  {
    id: 'Shoeswear',
    label: '◈ LIMITED DROP',
    labelColor: '#f87171',
    labelBg: 'rgba(239,68,68,0.2)',
    labelBorder: 'rgba(239,68,68,0.5)',
    title: 'Just Do It.',
    titleAccent: 'Then Earn It.',
    accentColor: '#ef4444',
    cta: 'Grab the Drop →',
    ctaBg: '#dc2626',
    ctaText: '#ffffff',
    sub: 'Only 48 left · 5X CI Points',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=85&fit=crop',
    gradientColors: ['rgba(20,0,0,0.95)', 'rgba(20,0,0,0.35)', 'transparent'] as const,
  },
  {
    id: 'Cosmetic',
    label: '◇ DIOR BEAUTY',
    labelColor: '#f9a8d4',
    labelBg: 'rgba(236,72,153,0.2)',
    labelBorder: 'rgba(236,72,153,0.5)',
    title: 'Your Skin.',
    titleAccent: 'Your Story.',
    accentColor: '#f472b6',
    cta: 'Explore Beauty →',
    ctaBg: '#ec4899',
    ctaText: '#ffffff',
    sub: 'Free gift · Orders above ₹2k',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=85&fit=crop',
    gradientColors: ['rgba(30,0,20,0.95)', 'rgba(30,0,20,0.35)', 'transparent'] as const,
  },
  {
    id: 'pay-checkout',
    label: '✦ CIKKA REWARDS',
    labelColor: '#c4b5fd',
    labelBg: 'rgba(124,58,237,0.25)',
    labelBorder: 'rgba(124,58,237,0.5)',
    title: 'Spend Smart.',
    titleAccent: 'Earn 10X More.',
    accentColor: '#a78bfa',
    cta: 'Start Earning →',
    ctaBg: '#7c3aed',
    ctaText: '#ffffff',
    sub: 'No minimum spend',
    image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=85&fit=crop',
    gradientColors: ['rgba(10,2,30,0.97)', 'rgba(10,2,30,0.5)', 'transparent'] as const,
  },
];

/* ── 4 LUXURY CATEGORIES ── */
const CATEGORIES = [
  { id: 'Cosmetic', label: 'Cosmetic' },
  { id: 'Fashion', label: 'Fashion' },
  { id: 'Bags', label: 'Bags' },
  { id: 'Shoeswear', label: 'Shoeswear' },
];

/* ── 10 LUXURY BRANDS (EXACT FROM HTML) ── */
interface BrandItem {
  id: string;
  name: string;
  subtitle: string;
  type: 'apple' | 'nike' | 'rolex' | 'sony' | 'zara' | 'samsung' | 'levis' | 'hm' | 'dyson' | 'puma';
}

const BRANDS: BrandItem[] = [
  { id: 'Apple', name: 'Apple', subtitle: 'Official Store', type: 'apple' },
  { id: 'Nike', name: 'Nike', subtitle: 'Sportswear', type: 'nike' },
  { id: 'Sony', name: 'Sony', subtitle: 'Audio & Tech', type: 'sony' },
  { id: 'Zara', name: 'Zara', subtitle: 'Runway Fashion', type: 'zara' },
  { id: 'Samsung', name: 'Samsung', subtitle: 'Mobiles & Displays', type: 'samsung' },
  { id: 'Levis', name: "Levi's", subtitle: 'Denim & Apparel', type: 'levis' },
  { id: 'HM', name: 'H&M', subtitle: 'Urban Essentials', type: 'hm' },
  { id: 'Rolex', name: 'Rolex', subtitle: 'Luxury Timepieces', type: 'rolex' },
  { id: 'Dyson', name: 'Dyson', subtitle: 'Tech & Beauty', type: 'dyson' },
  { id: 'Puma', name: 'Puma', subtitle: 'Performance Footwear', type: 'puma' },
];

const SEARCH_TICKER_WORDS = ['brands', 'products', 'categories', 'styles', 'trends', 'points'];

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onSelectTab?: (tab: string) => void;
  onBack?: () => void;
}

export default function MallScreen({ onNavigate, onSelectTab }: MallScreenProps) {
  const [search, setSearch] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [cartCount, setCartCount] = useState<number>(0);
  const [activeBanner, setActiveBanner] = useState(0);
  const [infiniteProducts, setInfiniteProducts] = useState<MallProduct[]>(() => MALL_PRODUCTS.slice(16));
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Share Modal State
  const [shareProduct, setShareProduct] = useState<MallProduct | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Animated Word Ticker
  const tickerIndex = useRef(0);
  const tickerCurrentY = useRef(new Animated.Value(0)).current;
  const tickerNextY = useRef(new Animated.Value(22)).current;
  const [currentWord, setCurrentWord] = useState(SEARCH_TICKER_WORDS[0]);
  const [nextWord, setNextWord] = useState(SEARCH_TICKER_WORDS[1]);

  // Banner Scroll ref
  const bannerScrollRef = useRef<ScrollView>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Word ticker loop
  useEffect(() => {
    const interval = setInterval(() => {
      const nextIdx = (tickerIndex.current + 1) % SEARCH_TICKER_WORDS.length;
      const nextNextIdx = (nextIdx + 1) % SEARCH_TICKER_WORDS.length;

      setNextWord(SEARCH_TICKER_WORDS[nextIdx]);
      tickerNextY.setValue(22);

      Animated.parallel([
        Animated.timing(tickerCurrentY, {
          toValue: -22,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(tickerNextY, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
      ]).start(() => {
        tickerIndex.current = nextIdx;
        setCurrentWord(SEARCH_TICKER_WORDS[nextIdx]);
        setNextWord(SEARCH_TICKER_WORDS[nextNextIdx]);
        tickerCurrentY.setValue(0);
        tickerNextY.setValue(22);
      });
    }, 2400);

    return () => clearInterval(interval);
  }, []);

  // Banner auto-play carousel
  useEffect(() => {
    bannerTimerRef.current = setInterval(() => {
      setActiveBanner((prev) => {
        const next = (prev + 1) % BANNERS.length;
        bannerScrollRef.current?.scrollTo({
          x: next * (SCREEN_W - 32),
          animated: true,
        });
        return next;
      });
    }, 4000);

    return () => {
      if (bannerTimerRef.current) clearInterval(bannerTimerRef.current);
    };
  }, []);

  // Wishlist toggle
  const toggleWishlist = useCallback((id: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Infinite Scroll Trigger
  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 180;

    if (isCloseToBottom && !isLoadingMore) {
      setIsLoadingMore(true);
      setTimeout(() => {
        setInfiniteProducts((prev) => [
          ...prev,
          ...MALL_PRODUCTS.slice(0, 4).map((p, idx) => ({
            ...p,
            id: `${p.id}-feed-${prev.length + idx}`,
          })),
        ]);
        setIsLoadingMore(false);
      }, 900);
    }
  };

  // Open Product Details
  const handleProductPress = (product: MallProduct) => {
    if (onNavigate) {
      onNavigate('mall-product', { id: product.id, product: JSON.stringify(product) });
    }
  };

  // Open Category
  const handleCategoryPress = (category: string) => {
    if (onNavigate) {
      onNavigate('mall-category', { category });
    }
  };

  // Open Cart
  const handleCartPress = () => {
    if (onNavigate) {
      onNavigate('mall-cart');
    }
  };

  // Open Wishlist
  const handleWishlistPress = () => {
    if (onNavigate) {
      onNavigate('mall-category', { category: 'wishlist' });
    }
  };

  // Native Share trigger
  const triggerNativeShare = async (prod: MallProduct) => {
    try {
      const ciPts = getCIPointsForPrice(prod.price, 1);
      await Share.share({
        title: `${prod.title} • Cikka Mall`,
        message: `🛍️ Check out ${prod.title} on Cikka Mall!\n💰 Price: ₹${prod.price.toLocaleString('en-IN')}\n🎁 Earn +${ciPts} CI Points!\n\n🔗 https://cikka.club/cikkamall/${prod.id}`,
      });
    } catch (_) {}
  };

  /* ── RENDER PRODUCT CARD (EXACT MATCH FOR WINDOW.CREATEMALLCARDHTML) ── */
  const renderProductCard = (p: MallProduct) => {
    const isFav = wishlist.has(p.id);
    const ciPts = getCIPointsForPrice(p.price, 1);

    return (
      <TouchableOpacity
        key={p.id}
        style={styles.cardContainer}
        activeOpacity={0.88}
        onPress={() => handleProductPress(p)}
      >
        <View style={styles.cardInnerTop}>
          {/* Card Image Container */}
          <View style={styles.cardImageWrap}>
            <Image source={{ uri: p.image }} style={styles.cardImage} resizeMode="cover" />

            {/* Wishlist Button */}
            <TouchableOpacity
              style={styles.cardHeartBtn}
              activeOpacity={0.8}
              onPress={(e) => {
                e.stopPropagation();
                toggleWishlist(p.id);
              }}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill={isFav ? '#f43f5e' : 'none'} stroke={isFav ? '#f43f5e' : '#475569'} strokeWidth={2}>
                <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Product Title */}
          <Text style={styles.cardTitle} numberOfLines={2}>
            {p.title}
          </Text>

          {/* Brand & Rating Row */}
          <View style={styles.cardBrandRow}>
            <Text style={styles.cardBrandText} numberOfLines={1}>
              {p.brand || 'Official Partner'}
            </Text>
            <View style={styles.cardRatingWrap}>
              <Text style={styles.cardStar}>★</Text>
              <Text style={styles.cardRatingScore}>{p.rating || '4.8'}</Text>
            </View>
          </View>
        </View>

        {/* Divider + Price & CI Points Row */}
        <View style={styles.cardPriceRow}>
          <Text style={styles.cardPriceText}>
            ₹{p.price.toLocaleString('en-IN')}
          </Text>
          <Text style={styles.cardPointsText}>
            +{ciPts} CI Pts
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  /* ── RENDER BRAND LOGO ── */
  const renderBrandLogo = (type: BrandItem['type']) => {
    switch (type) {
      case 'apple':
        return (
          <Svg width={32} height={32} viewBox="0 0 170 170" fill="#0f172a">
            <Path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.34.13-9.14-1.9-14.4-6.07-3.67-3.03-7.66-7.8-11.96-14.32-6.43-9.87-11.54-20.73-15.34-32.58-3.8-11.85-5.7-23.2-5.7-34.05 0-14.75 3.66-26.74 10.97-35.97 7.31-9.23 16.51-13.9 27.6-14.01 4.58 0 9.87 1.2 15.87 3.6 6 2.4 10.3 3.6 12.9 3.6 2.1 0 6.4-1.2 12.9-3.6 6.5-2.4 11.6-3.5 15.3-3.3 10.2.6 18.5 4.3 24.9 11.1-9.1 5.5-13.6 13.2-13.5 23.1.1 7.7 3 14.2 8.7 19.5 5.7 5.3 12.6 8.2 20.7 8.7-2.6 7.7-6 15.2-10.2 22.5zM119.22 31.85c0-6.4 2.3-12.4 6.9-18 4.6-5.6 10.4-8.8 17.4-9.6.2.8.3 1.6.3 2.5 0 6.5-2.3 12.5-6.9 18-4.6 5.5-10.5 8.7-17.7 9.6z" />
          </Svg>
        );
      case 'nike':
        return (
          <Svg width={34} height={34} viewBox="0 0 24 24" fill="#0f172a">
            <Path d="M21.71 6.32c-3.54 3.78-7.79 7.42-12.3 10.36-2.02 1.32-4.14 2.38-6.37 2.32-1.74-.05-2.95-.91-3.04-2.63-.08-1.57.87-3.05 2.21-4.04 1.76-1.3 3.86-2.14 6-2.82 2.33-.74 4.71-1.29 7.12-1.63 1.95-.27 3.91-.42 5.87-.42.22 0 .43.01.65.04.14 2.01-.2 2.9-2.14 2.9-1.57 0-3.13.15-4.68.42-2.18.38-4.32.95-6.4 1.74-1.8.69-3.53 1.54-5.06 2.65-.92.67-1.63 1.56-1.55 2.76.08 1.15 1.05 1.77 2.17 1.77 1.83 0 3.58-.87 5.25-1.92 4.12-2.58 8.04-5.83 11.45-9.35 1.4-1.44 2.4-2.8 3.02-4.19z" />
          </Svg>
        );
      case 'rolex':
        return (
          <Svg width={30} height={30} viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b">
            <Path d="M12 2l2.4 5.2L20 5l-2.4 6.8L22 15l-6.8-1.2L12 21l-3.2-7.2L2 15l4.4-3.2L4 5l5.6 2.2z" />
          </Svg>
        );
      case 'sony':
        return <Text style={styles.brandSonyText}>SONY</Text>;
      case 'zara':
        return <Text style={styles.brandZaraText}>ZARA</Text>;
      case 'samsung':
        return <Text style={styles.brandSamsungText}>SAMSUNG</Text>;
      case 'levis':
        return <Text style={styles.brandLevisText}>LEVI'S</Text>;
      case 'hm':
        return <Text style={styles.brandHmText}>H&M</Text>;
      case 'dyson':
        return <Text style={styles.brandDysonText}>dyson</Text>;
      case 'puma':
        return <Text style={styles.brandPumaText}>PUMA</Text>;
      default:
        return null;
    }
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Safe Area Top Offset */}
      <View style={styles.safeAreaTop} />

      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* ── 1. HEADER & QUICK ACTION COUNTERS ── */}
        <View style={styles.headerBar}>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerMainTitle}>Cikka Mall</Text>
            <Text style={styles.headerSubTitle}>Credit Card Exclusive</Text>
          </View>

          <View style={styles.headerIconsRow}>
            {/* Wishlist Counter Button */}
            <TouchableOpacity
              style={styles.headerIconBtn}
              activeOpacity={0.8}
              onPress={handleWishlistPress}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </Svg>
              {wishlist.size > 0 && (
                <View style={styles.wishlistBadge}>
                  <Text style={styles.badgeText}>{wishlist.size}</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Shopping Bag Counter Button */}
            <TouchableOpacity
              style={styles.headerIconBtn}
              activeOpacity={0.8}
              onPress={handleCartPress}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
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

        {/* ── 2. ANIMATED SEARCH BAR ── */}
        <View style={styles.searchBarOuter}>
          <View style={[styles.searchBarInner, isFocused && styles.searchBarFocused]}>
            <View style={styles.searchLeftWrap}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                <Circle cx={11} cy={11} r={8} />
                <Line x1="21" y1="21" x2="16.65" y2="16.65" />
              </Svg>

              {/* Ticker Overlay (Only active when input is empty and unfocused) */}
              {!search && !isFocused && (
                <View style={styles.tickerOverlay} pointerEvents="none">
                  <Text style={styles.tickerStatic}>Search by </Text>
                  <View style={styles.tickerBox}>
                    <Animated.Text
                      style={[
                        styles.tickerWord,
                        { transform: [{ translateY: tickerCurrentY }] },
                      ]}
                    >
                      {currentWord}
                    </Animated.Text>
                    <Animated.Text
                      style={[
                        styles.tickerWord,
                        styles.tickerWordNext,
                        { transform: [{ translateY: tickerNextY }] },
                      ]}
                    >
                      {nextWord}
                    </Animated.Text>
                  </View>
                  <Text style={styles.tickerStatic}>.....</Text>
                </View>
              )}

              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                returnKeyType="search"
                autoCapitalize="none"
              />
            </View>

            <TouchableOpacity
              style={styles.filterBtn}
              activeOpacity={0.8}
              onPress={() => handleCategoryPress('all')}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.2}>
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

        {/* ── 3. HERO AD BANNER CAROUSEL ── */}
        <View style={styles.bannerContainer}>
          <ScrollView
            ref={bannerScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const page = Math.round(e.nativeEvent.contentOffset.x / (SCREEN_W - 32));
              setActiveBanner(page);
            }}
          >
            {BANNERS.map((banner) => (
              <TouchableOpacity
                key={banner.id}
                style={styles.bannerSlide}
                activeOpacity={0.94}
                onPress={() => handleCategoryPress(banner.id)}
              >
                <Image source={{ uri: banner.image }} style={styles.bannerImage} resizeMode="cover" />

                <LinearGradient
                  colors={banner.gradientColors}
                  start={{ x: 0.5, y: 1 }}
                  end={{ x: 0.5, y: 0 }}
                  style={styles.bannerGradientOverlay}
                />

                {/* Top Badge */}
                <View style={[styles.bannerBadge, { backgroundColor: banner.labelBg, borderColor: banner.labelBorder }]}>
                  <Text style={[styles.bannerBadgeText, { color: banner.labelColor }]}>
                    {banner.label}
                  </Text>
                </View>

                {/* Bottom Content */}
                <View style={styles.bannerBottomContent}>
                  <Text style={styles.bannerTitle}>
                    {banner.title}{'\n'}
                    <Text style={{ color: banner.accentColor }}>{banner.titleAccent}</Text>
                  </Text>

                  <View style={styles.bannerActionRow}>
                    <TouchableOpacity
                      style={[styles.bannerCTAButton, { backgroundColor: banner.ctaBg }]}
                      activeOpacity={0.88}
                      onPress={() => handleCategoryPress(banner.id)}
                    >
                      <Text style={[styles.bannerCTAText, { color: banner.ctaText }]}>
                        {banner.cta}
                      </Text>
                    </TouchableOpacity>
                    <Text style={styles.bannerSubText}>{banner.sub}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Embedded Pagination Dots Inside Banner */}
          <View style={styles.bannerDotsWrap}>
            {BANNERS.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.bannerDot,
                  idx === activeBanner && styles.bannerDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* ── 4. CATEGORIES QUICK NAV (4 LUXURY CARDS) ── */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionCategoryHeader}>CATEGORIES</Text>
          <View style={styles.categoriesGrid}>
            {/* Cosmetic */}
            <TouchableOpacity
              style={styles.categoryCard}
              activeOpacity={0.85}
              onPress={() => handleCategoryPress('Cosmetic')}
            >
              <View style={styles.categoryIconBox}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M5.5 11.5v6.5a1.5 1.5 0 0 0 1.5 1.5h2a1.5 1.5 0 0 0 1.5-1.5v-6.5" />
                  <Path d="M5.5 11.5h5" />
                  <Path d="M6.5 11.5V7.8L9.5 5.5v6" />
                  <Circle cx={16.5} cy={9.5} r={3.5} />
                  <Path d="M16.5 13v5.5M14 18.5h5" />
                </Svg>
              </View>
              <Text style={styles.categoryLabel}>Cosmetic</Text>
            </TouchableOpacity>

            {/* Fashion */}
            <TouchableOpacity
              style={styles.categoryCard}
              activeOpacity={0.85}
              onPress={() => handleCategoryPress('Fashion')}
            >
              <View style={styles.categoryIconBox}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M9 4a3 3 0 0 0 6 0l3.5 2.5L20.5 9.5l-3 1.5-1.5-1.5V18a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9.5L6.5 11l-3-1.5 2-3L9 4z" />
                </Svg>
              </View>
              <Text style={styles.categoryLabel}>Fashion</Text>
            </TouchableOpacity>

            {/* Bags */}
            <TouchableOpacity
              style={styles.categoryCard}
              activeOpacity={0.85}
              onPress={() => handleCategoryPress('Bags')}
            >
              <View style={styles.categoryIconBox}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2.2}>
                  <Path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0z" />
                </Svg>
              </View>
              <Text style={styles.categoryLabel}>Bags</Text>
            </TouchableOpacity>

            {/* Shoeswear */}
            <TouchableOpacity
              style={styles.categoryCard}
              activeOpacity={0.85}
              onPress={() => handleCategoryPress('Shoeswear')}
            >
              <View style={styles.categoryIconBox}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2.2}>
                  <Path strokeLinecap="round" strokeLinejoin="round" d="M3 17h18M4 17l1-5 6-3 4 3 4 1v4H4zm5-6l2 3m2-3l2 3" />
                </Svg>
              </View>
              <Text style={styles.categoryLabel}>Shoeswear</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── 5. FEATURED PRIVILEGES (2x2 GRID) ── */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Featured Privileges</Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
              <Text style={styles.viewAllBtn}>View All →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.twoColumnGrid}>
            {MALL_PRODUCTS.slice(0, 4).map(renderProductCard)}
          </View>
        </View>

        {/* ── 6. FULL-WIDTH AD POSTER 1 (ELEVATE YOUR WARDROBE) ── */}
        <TouchableOpacity
          style={styles.adPosterWrap}
          activeOpacity={0.92}
          onPress={() => handleCategoryPress('Fashion')}
        >
          <LinearGradient
            colors={['#581c87', '#312e81', '#020617']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.adPosterGradient}
          >
            <View style={styles.adPosterTextWrap}>
              <Text style={styles.adPosterTag}>FASHION EDIT</Text>
              <Text style={styles.adPosterTitle}>Elevate Your Wardrobe</Text>
              <Text style={styles.adPosterSub}>Extra 10% Off with HDFC Regalia</Text>
            </View>
            <View style={styles.adPosterCTAWhite}>
              <Text style={styles.adPosterCTATextBlack}>Explore →</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* ── 7. SEARCH BY BRANDS (10 LUXURY BRAND CARDS) ── */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.brandSectionHeader}>SEARCH BY BRANDS</Text>
            <Text style={styles.brandSwipeHeader}>Swipe →</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brandsScrollContent}
          >
            {BRANDS.map((b) => (
              <TouchableOpacity
                key={b.id}
                style={styles.brandCard}
                activeOpacity={0.88}
                onPress={() => handleCategoryPress(b.id)}
              >
                <View style={styles.brandLogoBox}>
                  {renderBrandLogo(b.type)}
                </View>
                <View style={styles.brandInfoBox}>
                  <Text style={styles.brandTitleText}>{b.name}</Text>
                  <Text style={styles.brandSubText}>{b.subtitle}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── 8. TRENDING 🔥 GRID (2x2 GRID) ── */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Trending 🔥</Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
              <Text style={styles.viewAllBtn}>View All →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.twoColumnGrid}>
            {MALL_PRODUCTS.slice(4, 8).map(renderProductCard)}
          </View>
        </View>

        {/* ── 9. FULL-WIDTH AD POSTER 2 (IMMERSE IN SOUND) ── */}
        <TouchableOpacity
          style={styles.adPosterWrap}
          activeOpacity={0.92}
          onPress={() => handleProductPress(MALL_PRODUCTS[0])}
        >
          <LinearGradient
            colors={['#020617', '#0f172a', '#1e293b']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.adPosterGradient}
          >
            <View style={styles.adPosterTextWrap}>
              <Text style={styles.adPosterTagGreen}>AUDIO ACOUSTICS</Text>
              <Text style={styles.adPosterTitle}>Immerse in Sound</Text>
              <Text style={styles.adPosterSub}>Sony & Apple Audio Exclusives</Text>
            </View>
            <View style={styles.adPosterCTAEmerald}>
              <Text style={styles.adPosterCTATextWhite}>Pre-Order →</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* ── 10. YOUR INTEREST GRID (2x2 GRID) ── */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Your Interest</Text>
          <View style={[styles.twoColumnGrid, { marginTop: 10 }]}>
            {MALL_PRODUCTS.slice(8, 12).map(renderProductCard)}
          </View>
        </View>

        {/* ── 11. YOU MIGHT LIKE GRID (2x2 GRID) ── */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>You Might Like</Text>
          <View style={[styles.twoColumnGrid, { marginTop: 10 }]}>
            {MALL_PRODUCTS.slice(12, 16).map(renderProductCard)}
          </View>
        </View>

        {/* ── 12. INFINITE DISCOVERY ✨ (LIVE FEED) ── */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Infinite Discovery ✨</Text>
            <View style={styles.liveFeedBadge}>
              <Text style={styles.liveFeedBadgeText}>LIVE FEED</Text>
            </View>
          </View>
          <View style={styles.twoColumnGrid}>
            {infiniteProducts.map(renderProductCard)}
          </View>

          {/* Loader Spinner */}
          <View style={styles.scrollLoaderWrap}>
            {isLoadingMore ? (
              <>
                <ActivityIndicator size="small" color="#7c3aed" />
                <Text style={styles.loaderText}>Discovering more privileges...</Text>
              </>
            ) : (
              <Text style={styles.loaderSubtle}>Scroll for infinite luxury discoveries</Text>
            )}
          </View>
        </View>

        {/* Space for Floating Bottom Navbar */}
        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ── 13. SHARE MODAL BOTTOM SHEET ── */}
      {shareProduct && (
        <Modal
          visible={!!shareProduct}
          transparent
          animationType="fade"
          onRequestClose={() => setShareProduct(null)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShareProduct(null)}
          >
            <View style={styles.shareSheetContent} onStartShouldSetResponder={() => true}>
              <View style={styles.shareHeaderRow}>
                <View style={styles.shareHeaderLeft}>
                  <View style={styles.shareIconPill}>
                    <Svg width={14} height={14} fill="none" stroke="#7c3aed" strokeWidth={2.2} viewBox="0 0 24 24">
                      <Circle cx="18" cy="5" r="3" />
                      <Circle cx="6" cy="12" r="3" />
                      <Circle cx="18" cy="19" r="3" />
                      <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </Svg>
                  </View>
                  <Text style={styles.shareSheetTitle}>Share Privilege Product</Text>
                </View>
                <TouchableOpacity
                  style={styles.shareCloseBtn}
                  onPress={() => setShareProduct(null)}
                >
                  <Svg width={14} height={14} fill="none" stroke="#475569" strokeWidth={2.2} viewBox="0 0 24 24">
                    <Line x1="18" y1="6" x2="6" y2="18" />
                    <Line x1="6" y1="6" x2="18" y2="18" />
                  </Svg>
                </TouchableOpacity>
              </View>

              {/* Product Preview Card */}
              <View style={styles.shareProductCard}>
                <Image source={{ uri: shareProduct.image }} style={styles.shareProductImg} />
                <View style={styles.shareProductInfo}>
                  <Text style={styles.shareProductBrand}>{shareProduct.brand}</Text>
                  <Text style={styles.shareProductName} numberOfLines={1}>{shareProduct.title}</Text>
                  <View style={styles.sharePriceRow}>
                    <Text style={styles.shareProductPrice}>₹{shareProduct.price.toLocaleString('en-IN')}</Text>
                    <Text style={styles.shareProductPoints}>● +{getCIPointsForPrice(shareProduct.price, 1)} Pts</Text>
                  </View>
                </View>
              </View>

              {/* Copy Link Row */}
              <View style={styles.shareLinkBox}>
                <Text style={styles.shareLinkUrl} numberOfLines={1}>
                  cikka.club/cikkamall/{shareProduct.id}
                </Text>
                <TouchableOpacity
                  style={[styles.shareCopyBtn, shareCopied && styles.shareCopyBtnSuccess]}
                  onPress={() => {
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 2000);
                  }}
                >
                  <Text style={styles.shareCopyBtnText}>{shareCopied ? '✓ Copied' : 'Copy Link'}</Text>
                </TouchableOpacity>
              </View>

              {/* Social Channels */}
              <TouchableOpacity
                style={styles.systemShareBtn}
                onPress={() => {
                  setShareProduct(null);
                  triggerNativeShare(shareProduct);
                }}
              >
                <Text style={styles.systemShareBtnText}>Share via Apps →</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  safeAreaTop: {
    height: Platform.OS === 'ios' ? 46 : StatusBar.currentHeight || 24,
    backgroundColor: '#ffffff',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 16,
  },

  /* ── 1. HEADER ── */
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
    fontSize: 17,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  headerSubTitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  headerIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wishlistBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#f43f5e',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '900',
  },

  /* ── 2. SEARCH BAR & TICKER ── */
  searchBarOuter: {
    width: '100%',
  },
  searchBarInner: {
    width: '100%',
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(226, 232, 240, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.8)',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchBarFocused: {
    backgroundColor: '#ffffff',
    borderColor: '#94a3b8',
  },
  searchLeftWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    position: 'relative',
    height: '100%',
  },
  tickerOverlay: {
    position: 'absolute',
    left: 26,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  tickerStatic: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
  },
  tickerBox: {
    height: 22,
    overflow: 'hidden',
    position: 'relative',
    minWidth: 70,
  },
  tickerWord: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
    height: 22,
    lineHeight: 22,
  },
  tickerWordNext: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    fontWeight: '500',
    color: '#09090b',
  },
  filterBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(203, 213, 225, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── 3. HERO BANNER CAROUSEL ── */
  bannerContainer: {
    width: '100%',
    height: 220,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  bannerSlide: {
    width: SCREEN_W - 32,
    height: 220,
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 18,
  },
  bannerImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  bannerGradientOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  bannerBadge: {
    position: 'absolute',
    top: 14,
    left: 18,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  bannerBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  bannerBottomContent: {
    gap: 8,
    marginBottom: 8,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    lineHeight: 25,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  bannerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerCTAButton: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCTAText: {
    fontSize: 11,
    fontWeight: '900',
  },
  bannerSubText: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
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
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  bannerDotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ffffff',
  },

  /* ── 4. CATEGORIES ── */
  sectionWrap: {
    width: '100%',
  },
  sectionCategoryHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  categoriesGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  categoryCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(226, 232, 240, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  categoryIconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
  },

  /* ── 5. PRODUCT GRIDS ── */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  viewAllBtn: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7c3aed',
  },
  twoColumnGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  cardContainer: {
    width: (SCREEN_W - 32 - 10) / 2,
    borderRadius: 16,
    backgroundColor: 'rgba(226, 232, 240, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.5)',
    padding: 10,
    justifyContent: 'space-between',
  },
  cardInnerTop: {
    width: '100%',
  },
  cardImageWrap: {
    width: '100%',
    height: 125,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 8,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 16,
  },
  cardBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  cardBrandText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#94a3b8',
    flex: 1,
  },
  cardRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardStar: {
    color: '#fbbf24',
    fontSize: 10,
  },
  cardRatingScore: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#475569',
  },
  cardPriceRow: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(203, 213, 225, 0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0f172a',
  },
  cardPointsText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#7c3aed',
    letterSpacing: -0.2,
  },

  /* ── 6. AD POSTERS ── */
  adPosterWrap: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  adPosterGradient: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adPosterTextWrap: {
    gap: 3,
    maxWidth: '70%',
  },
  adPosterTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#d8b4fe',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  adPosterTagGreen: {
    fontSize: 10,
    fontWeight: '700',
    color: '#34d399',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  adPosterTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  adPosterSub: {
    fontSize: 11,
    color: '#cbd5e1',
  },
  adPosterCTAWhite: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#ffffff',
  },
  adPosterCTATextBlack: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  adPosterCTAEmerald: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#10b981',
  },
  adPosterCTATextWhite: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },

  /* ── 7. BRANDS ── */
  brandSectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  brandSwipeHeader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  brandsScrollContent: {
    gap: 10,
    paddingVertical: 4,
  },
  brandCard: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  brandLogoBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandInfoBox: {
    gap: 1,
  },
  brandTitleText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  brandSubText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94a3b8',
  },
  brandSonyText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: '#0f172a',
  },
  brandZaraText: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: '#0f172a',
  },
  brandSamsungText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1e3a8a',
    letterSpacing: -0.5,
  },
  brandLevisText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#dc2626',
    letterSpacing: -0.2,
  },
  brandHmText: {
    fontSize: 16,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#dc2626',
  },
  brandDysonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0f172a',
  },
  brandPumaText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },

  /* ── 8. INFINITE FEED ── */
  liveFeedBadge: {
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: 'rgba(196, 181, 253, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  liveFeedBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7c3aed',
    letterSpacing: 0.5,
  },
  scrollLoaderWrap: {
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loaderText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94a3b8',
  },
  loaderSubtle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#cbd5e1',
  },

  /* ── SHARE MODAL ── */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  shareSheetContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 16,
  },
  shareHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  shareHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shareIconPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f3e8ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareSheetTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  shareCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareProductCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  shareProductImg: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  shareProductInfo: {
    flex: 1,
    gap: 2,
  },
  shareProductBrand: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#7c3aed',
    textTransform: 'uppercase',
  },
  shareProductName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  sharePriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shareProductPrice: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0f172a',
  },
  shareProductPoints: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7c3aed',
  },
  shareLinkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    paddingLeft: 12,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  shareLinkUrl: {
    flex: 1,
    fontSize: 11,
    color: '#334155',
  },
  shareCopyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#09090b',
  },
  shareCopyBtnSuccess: {
    backgroundColor: '#10b981',
  },
  shareCopyBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  systemShareBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  systemShareBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
