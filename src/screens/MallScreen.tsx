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
  Vibration,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Svg, { Path, Line, Circle, Polyline, Rect } from 'react-native-svg';
import CikkaBlurBackdrop from '../components/common/CikkaBlurBackdrop';
import { useNavVisibility } from '../context/NavVisibilityContext';
import MallShareModal from '@/components/mall/MallShareModal';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

/* ── 18 PRODUCTS CATALOG ── */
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
    title: 'iPhone 16 Pro Max 256GB',
    brand: 'Apple',
    category: 'Electronics',
    price: 144900,
    rating: 4.9,
    reviews: 3210,
    multiplier: 12,
    image: 'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?w=800&q=80',
    specs: ['Titanium Frame', 'A18 Pro Chip', '48MP Fusion Camera'],
    colors: ['Natural Titanium', 'Black Titanium'],
    sizes: ['256GB'],
  },
  {
    id: 'p2',
    title: 'Air Jordan 1 Retro High OG',
    brand: 'Nike',
    category: 'Shoeswear',
    price: 21995,
    rating: 4.9,
    reviews: 2450,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
    specs: ['Full Leather Upper', 'Encapsulated Air-Sole'],
    colors: ['Chicago Red/Black/White'],
    sizes: ['UK 8', 'UK 9', 'UK 10'],
  },
  {
    id: 'p3',
    title: 'WH-1000XM5 Wireless Headphones',
    brand: 'Sony',
    category: 'Electronics',
    price: 29990,
    rating: 4.9,
    reviews: 1420,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
    specs: ['Industry Leading ANC', '30h Battery Life', 'Auto NC Optimizer'],
    colors: ['Obsidian Black', 'Silver Grey'],
    sizes: ['Standard'],
  },
  {
    id: 'p4',
    title: 'Sauvage Elixir Parfum 100ml',
    brand: 'Dior Beauty',
    category: 'Cosmetic',
    price: 18900,
    rating: 4.9,
    reviews: 890,
    multiplier: 8,
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
    specs: ['Nightfall Lavender', 'Spicy Cinnamon & Nutmeg', 'Rich Amber Woods'],
    colors: ['Noir Glass'],
    sizes: ['100ml'],
  },
  {
    id: 'p5',
    title: 'Volta Pro Wireless Headphones',
    brand: 'Volta Audio',
    category: 'Electronics',
    price: 24999,
    rating: 4.9,
    reviews: 1420,
    multiplier: 10,
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
    specs: ['Active Noise Cancelling', '40h Battery Life', 'Lossless Spatial Audio'],
    colors: ['Obsidian Black'],
    sizes: ['Standard'],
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
    specs: ['Max Air Cushioning', 'Breathable Mesh Upper'],
    colors: ['Crimson Red'],
    sizes: ['UK 9'],
  },
  {
    id: 'p7',
    title: 'Prestige Chronograph 42mm',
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
    id: 'p8',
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

/* ── HELPER: CI POINTS CALCULATION ── */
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

/* ── 5 HERO AD BANNERS (Exact Nike Limited Drop Match) ── */
const BANNERS = [
  {
    id: 'Shoeswear',
    badge: '♦ LIMITED DROP',
    title1: 'Just ',
    titleAccent: 'Do It.',
    title2: 'Then Earn It.',
    cta: 'Grab the Drop →',
    sub: 'Only 48 left · 5X CI Points',
    gradientColors: ['#3A0404', '#150101'] as const,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
  {
    id: 'Electronics',
    badge: '⬡ NEW ARRIVAL',
    title1: 'iPhone 16 Pro.',
    titleAccent: 'Titanium.',
    title2: 'Then Earn It.',
    cta: 'Shop Now →',
    sub: '10X Points · Extra 5% off',
    gradientColors: ['#0A1224', '#02050D'] as const,
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80',
  },
  {
    id: 'Watch',
    badge: '✦ PRESTIGE DROP',
    title1: 'Time is the ',
    titleAccent: 'Rarest Luxury.',
    title2: 'Earn Points.',
    cta: 'Explore Timepieces →',
    sub: 'Swiss Made · Free Concierge',
    gradientColors: ['#281E05', '#0E0A02'] as const,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
  },
  {
    id: 'Cosmetic',
    badge: '◇ NOIR BEAUTY',
    title1: 'Sensory Elegance. ',
    titleAccent: 'Glow.',
    title2: 'Then Earn It.',
    cta: 'Explore Beauty →',
    sub: 'Free Gift with purchase',
    gradientColors: ['#2C051D', '#0F020A'] as const,
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
  },
  {
    id: 'Fashion',
    badge: '✦ LUXURY EDIT',
    title1: 'Curated Trends. ',
    titleAccent: 'Elevate.',
    title2: 'Earn 10X Points.',
    cta: 'Discover Collection →',
    sub: 'Exclusive access for members',
    gradientColors: ['#1C0B35', '#0A0315'] as const,
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80',
  },
];

/* ── 4 LUXURY PILL CATEGORIES (Exact Match to Photo 1) ── */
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
}

const CATEGORY_ITEMS: CategoryPillItem[] = [
  {
    id: 'Cosmetic',
    name: 'Cosmetic',
    label: 'Cosm...',
    discount: 'UP TO 45% OFF',
    topBgColor: '#F5EBE1',
    bottomImage: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
  },
  {
    id: 'Fashion',
    name: 'Fashion',
    label: 'Fashion',
    discount: 'UP TO 55% OFF',
    topBgColor: '#EBF3FA',
    bottomImage: '',
    isSplit: true,
    splitLeftImage: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80',
    splitRightImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
  },
  {
    id: 'Bags',
    name: 'Bags',
    label: 'Bags',
    discount: 'UP TO 35% OFF',
    topBgColor: '#EBF5ED',
    bottomImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
  },
  {
    id: 'Shoeswear',
    name: 'Shoeswear',
    label: 'Shoes...',
    discount: 'UP TO 50% OFF',
    topBgColor: '#FDECEF',
    bottomImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
];

/* ── 10 BRANDS ── */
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

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onSelectTab?: (tab: string) => void;
  onBack?: () => void;
}

export default function MallScreen({ onNavigate, onSelectTab }: MallScreenProps) {
  const [search, setSearch] = useState('');
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [cartCount, setCartCount] = useState<number>(1); // 1 to match photo 1
  const [activeBanner, setActiveBanner] = useState(0);
  const [infiniteProducts, setInfiniteProducts] = useState<MallProduct[]>(() => MALL_PRODUCTS.slice(12));
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const { onScrollHandler, onScrollEndHandler } = useNavVisibility();

  // Sequential Entrance Animation Values
  const enterHeaderAnim = useRef(new Animated.Value(0)).current;
  const enterBannerAnim = useRef(new Animated.Value(0)).current;
  const enterCategoriesAnim = useRef(new Animated.Value(0)).current;
  const enterFeaturedAnim = useRef(new Animated.Value(0)).current;
  const enterCuratedAnim = useRef(new Animated.Value(0)).current;
  const enterBrandsAnim = useRef(new Animated.Value(0)).current;
  const enterFeedAnim = useRef(new Animated.Value(0)).current;

  // Run fluid sequential entrance animation on mount
  useEffect(() => {
    enterHeaderAnim.setValue(0);
    enterBannerAnim.setValue(0);
    enterCategoriesAnim.setValue(0);
    enterFeaturedAnim.setValue(0);
    enterCuratedAnim.setValue(0);
    enterBrandsAnim.setValue(0);
    enterFeedAnim.setValue(0);

    const createEntranceSpring = (val: Animated.Value) =>
      Animated.spring(val, {
        toValue: 1,
        damping: 18,
        mass: 0.8,
        stiffness: 140,
        useNativeDriver: true,
      });

    Animated.stagger(55, [
      createEntranceSpring(enterHeaderAnim),
      createEntranceSpring(enterBannerAnim),
      createEntranceSpring(enterCategoriesAnim),
      createEntranceSpring(enterFeaturedAnim),
      createEntranceSpring(enterCuratedAnim),
      createEntranceSpring(enterBrandsAnim),
      createEntranceSpring(enterFeedAnim),
    ]).start();
  }, []);

  // Hold / Long Press Preview Modal State
  interface OriginLayout {
    x: number;
    y: number;
    width: number;
    height: number;
  }
  const [previewProduct, setPreviewProduct] = useState<MallProduct | null>(null);
  const [modalMode, setModalMode] = useState<'preview' | 'share'>('preview');
  const [originLayout, setOriginLayout] = useState<OriginLayout | null>(null);
  const animProgress = useRef(new Animated.Value(0)).current;
  const shareMorphAnim = useRef(new Animated.Value(0)).current;
  const cardRefs = useRef<Record<string, View | null>>({});

  // Banner Scroll ref
  const bannerScrollRef = useRef<ScrollView>(null);

  // Toggle Wishlist
  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  // Open Product Details on normal tap
  const handleProductPress = (product: MallProduct) => {
    if (onNavigate) {
      onNavigate('mall-product', { id: product.id, product: JSON.stringify(product) });
    }
  };

  // Trigger Hold / Long Press Pop-up Modal with Origin Measurement
  const handleProductHold = (product: MallProduct, productId?: string) => {
    try {
      Vibration.vibrate(25);
    } catch (_) {}

    const key = productId || product.id;
    const targetRef = cardRefs.current[key];

    const triggerOpen = (layout: OriginLayout | null) => {
      setOriginLayout(layout);
      setModalMode('preview');
      setPreviewProduct(product);
      animProgress.setValue(0);
      shareMorphAnim.setValue(0);

      Animated.spring(animProgress, {
        toValue: 1,
        damping: 20,
        mass: 0.8,
        stiffness: 155,
        useNativeDriver: true,
      }).start();
    };

    if (targetRef && targetRef.measureInWindow) {
      targetRef.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          triggerOpen({ x, y, width, height });
        } else {
          triggerOpen(null);
        }
      });
    } else {
      triggerOpen(null);
    }
  };

  const handleOpenShareDirect = () => {
    try {
      Vibration.vibrate(20);
    } catch (_) {}
    setModalMode('share');
    shareMorphAnim.setValue(0);
    Animated.spring(shareMorphAnim, {
      toValue: 1,
      damping: 20,
      mass: 0.8,
      stiffness: 160,
      useNativeDriver: true,
    }).start();
  };

  const closePreview = () => {
    Animated.timing(animProgress, {
      toValue: 0,
      duration: 200,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start(() => {
      setPreviewProduct(null);
      setOriginLayout(null);
      setModalMode('preview');
      shareMorphAnim.setValue(0);
    });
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

  // Scroll Handler with nav hide
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollHandler(event);
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    if (contentOffset && contentOffset.y > 300 && contentSize && contentSize.height > 800) {
      const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 250;
      if (isCloseToBottom && !isLoadingMore) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setInfiniteProducts((prev) => [
            ...prev,
            ...MALL_PRODUCTS.map((p) => ({
              ...p,
              id: `${p.id}-inf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            })),
          ]);
          setIsLoadingMore(false);
        }, 800);
      }
    }
  }, [onScrollHandler, isLoadingMore]);

  /* ── RENDER 2-COLUMN PRODUCT CARD (Exact match to Photo 2) ── */
  const renderProductCard = (p: MallProduct) => {
    const isFav = wishlist.has(p.id);
    const ciPts = getCIPointsForPrice(p.price, 1);

    return (
      <View
        key={p.id}
        ref={(el) => {
          cardRefs.current[p.id] = el;
        }}
        collapsable={false}
        style={{ flex: 1 }}
      >
        <TouchableOpacity
          style={styles.cardContainer}
          activeOpacity={0.88}
          onPress={() => handleProductPress(p)}
          onLongPress={() => handleProductHold(p, p.id)}
          delayLongPress={220}
        >
          {/* Card Image Container */}
          <View style={styles.cardImageWrap}>
            <Image source={{ uri: p.image }} style={styles.cardImage} resizeMode="cover" />

            {/* Premium Animated Wishlist Floating Button */}
            <AnimatedHeartButton
              isFav={isFav}
              onPress={() => toggleWishlist(p.id)}
              size={17}
              buttonSize={36}
              style={styles.cardHeartBtn}
              backgroundColor="rgba(255, 255, 255, 0.82)"
            />
          </View>

          {/* Card Info */}
          <View style={styles.cardInfoWrap}>
            {/* Brand & Star Rating Row */}
            <View style={styles.cardBrandRow}>
              <Text style={styles.cardBrandText} numberOfLines={1}>
                {p.brand?.toUpperCase() || 'OFFICIAL'}
              </Text>
              <View style={styles.cardRatingWrap}>
                <Text style={styles.cardStar}>★</Text>
                <Text style={styles.cardRatingScore}>{p.rating ? p.rating.toFixed(1) : '4.9'}</Text>
              </View>
            </View>

            {/* Product Title */}
            <Text style={styles.cardTitle} numberOfLines={1}>
              {p.title}
            </Text>

            {/* Price & CI Points Badge Row */}
            <View style={styles.cardPriceRow}>
              <Text style={styles.cardPriceText}>
                ₹{p.price.toLocaleString('en-IN')}
              </Text>
              <View style={styles.cardPointsBadge}>
                <Text style={styles.cardPointsBadgeText}>
                  +{ciPts}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  // Chunk into pairs of 2 for strict two-column layout (identical to the coupon section)
  const chunkProductsInPairs = (items: MallProduct[]): MallProduct[][] => {
    const chunks: MallProduct[][] = [];
    for (let i = 0; i < items.length; i += 2) {
      chunks.push(items.slice(i, i + 2));
    }
    return chunks;
  };

  const renderProductGrid = (items: MallProduct[]) => {
    const pairs = chunkProductsInPairs(items);
    return (
      <View style={styles.gridContainer}>
        {pairs.map((pair, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.gridRow}>
            {pair.map(renderProductCard)}
            {pair.length === 1 && (
              <View style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
            )}
          </View>
        ))}
      </View>
    );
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
        onScrollEndDrag={onScrollEndHandler}
        onMomentumScrollEnd={onScrollEndHandler}
      >
        {/* ── 1. HEADER + SEARCH BAR (Sequential Entrance Step 1) ── */}
        <Animated.View
          style={{
            opacity: enterHeaderAnim,
            transform: [
              {
                translateY: enterHeaderAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-16, 0],
                }),
              },
            ],
          }}
        >
          {/* Header Bar */}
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
                <Svg width={20} height={20} viewBox="0 0 24 24" fill={wishlist.size > 0 ? '#f43f5e' : 'none'} stroke={wishlist.size > 0 ? '#f43f5e' : '#1e293b'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </Svg>
              </TouchableOpacity>

              {/* Shopping Bag Counter Button with Purple Badge "1" */}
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

          {/* Search Bar with Filter Sliders */}
          <View style={[styles.searchBarOuter, { marginTop: 12 }]}>
            <View style={styles.searchBarInner}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                <Circle cx={11} cy={11} r={8} />
                <Line x1="21" y1="21" x2="16.65" y2="16.65" />
              </Svg>

              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search by points..."
                placeholderTextColor="#64748b"
                returnKeyType="search"
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={styles.filterBtn}
                activeOpacity={0.8}
                onPress={() => handleCategoryPress('all')}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.2}>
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
        </Animated.View>

        {/* ── 2. HERO AD BANNER CAROUSEL (Sequential Entrance Step 2) ── */}
        <Animated.View
          style={{
            opacity: enterBannerAnim,
            transform: [
              {
                translateY: enterBannerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
              {
                scale: enterBannerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.94, 1],
                }),
              },
            ],
          }}
        >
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
                  <LinearGradient
                    colors={banner.gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFillObject}
                  />

                  {/* Floating Product Image on Right */}
                  <Image
                    source={{ uri: banner.image }}
                    style={styles.bannerShoeImage}
                    resizeMode="contain"
                  />

                  {/* Top Badge */}
                  <View style={styles.bannerBadge}>
                    <Text style={styles.bannerBadgeText}>{banner.badge}</Text>
                  </View>

                  {/* Main Content */}
                  <View style={styles.bannerContent}>
                    <Text style={styles.bannerTitle}>
                      {banner.title1}
                      <Text style={{ color: '#EF4444' }}>{banner.titleAccent}</Text>
                      {'\n'}
                      {banner.title2}
                    </Text>

                    <View style={styles.bannerBottomRow}>
                      <TouchableOpacity
                        style={styles.bannerCtaBtn}
                        activeOpacity={0.85}
                        onPress={() => handleCategoryPress(banner.id)}
                      >
                        <Text style={styles.bannerCtaText}>{banner.cta}</Text>
                      </TouchableOpacity>
                      <Text style={styles.bannerSubText}>{banner.sub}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* 5 Dots Indicator */}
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
        </Animated.View>

        {/* ── 3. CATEGORIES (4 Vertical Pill Cards - Sequential Entrance Step 3) ── */}
        <Animated.View
          style={{
            opacity: enterCategoriesAnim,
            transform: [
              {
                translateY: enterCategoriesAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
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
                  onPress={() => handleCategoryPress(cat.id)}
                >
                  {/* Top Portion with Color & Labels */}
                  <View style={[styles.categoryPillTop, { backgroundColor: cat.topBgColor }]}>
                    <Text style={styles.categoryPillTitle} numberOfLines={1}>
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
                          resizeMode="cover"
                        />
                        <Image
                          source={{ uri: cat.splitRightImage }}
                          style={styles.splitImgRight}
                          resizeMode="cover"
                        />
                      </View>
                    ) : (
                      <Image
                        source={{ uri: cat.bottomImage }}
                        style={styles.categorySingleImg}
                        resizeMode="cover"
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Animated.View>

        {/* ── 4. FEATURED PRIVILEGES (2-Column Grid - Sequential Entrance Step 4) ── */}
        <Animated.View
          style={{
            opacity: enterFeaturedAnim,
            transform: [
              {
                translateY: enterFeaturedAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [28, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Featured Privileges</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                <Text style={styles.viewAllBtn}>View All →</Text>
              </TouchableOpacity>
            </View>

            {renderProductGrid(MALL_PRODUCTS.slice(0, 4))}
          </View>
        </Animated.View>

        {/* ── 5. DISCOVER MORE PRIVILEGES (2-Column Grid - Sequential Entrance Step 5) ── */}
        <Animated.View
          style={{
            opacity: enterCuratedAnim,
            transform: [
              {
                translateY: enterCuratedAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [28, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Curated Collections</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                <Text style={styles.viewAllBtn}>View All →</Text>
              </TouchableOpacity>
            </View>

            {renderProductGrid(MALL_PRODUCTS.slice(4, 12))}
          </View>
        </Animated.View>

        {/* ── 6. SEARCH BY BRANDS (Sequential Entrance Step 6) ── */}
        <Animated.View
          style={{
            opacity: enterBrandsAnim,
            transform: [
              {
                translateY: enterBrandsAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionCategoryHeader}>SEARCH BY BRANDS</Text>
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
                  style={styles.brandPillCard}
                  activeOpacity={0.85}
                  onPress={() => handleCategoryPress(b.id)}
                >
                  <Text style={styles.brandPillName}>{b.name}</Text>
                  <Text style={styles.brandPillSub}>{b.subtitle}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Animated.View>

        {/* ── 7. INFINITE DISCOVERY LIVE FEED (Sequential Entrance Step 7) ── */}
        <Animated.View
          style={{
            opacity: enterFeedAnim,
            transform: [
              {
                translateY: enterFeedAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Infinite Discovery ✨</Text>
              <View style={styles.liveFeedBadge}>
                <Text style={styles.liveFeedBadgeText}>LIVE FEED</Text>
              </View>
            </View>
            {renderProductGrid(infiniteProducts)}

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
        </Animated.View>

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ── 8. HOLD / LONG-PRESS POP-UP PREVIEW & DIRECT SHARE MODAL (Profile Blur & Smooth Origin Morph Animation) ── */}
      {previewProduct && (() => {
        const TARGET_CARD_W = Math.min(SCREEN_W - 40, 360);
        const targetCenterX = SCREEN_W / 2;
        const targetCenterY = SCREEN_H / 2;

        const originCenterX = originLayout ? originLayout.x + originLayout.width / 2 : targetCenterX;
        const originCenterY = originLayout ? originLayout.y + originLayout.height / 2 : targetCenterY + 40;
        const deltaX = originCenterX - targetCenterX;
        const deltaY = originCenterY - targetCenterY;
        const initialScale = originLayout
          ? Math.max(0.35, Math.min(0.85, originLayout.width / TARGET_CARD_W))
          : 0.88;

        const cardScale = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [initialScale, 1],
        });

        const cardTranslateX = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [deltaX, 0],
        });

        const cardTranslateY = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [deltaY, 0],
        });

        const cardOpacity = animProgress.interpolate({
          inputRange: [0, 0.15, 1],
          outputRange: [0, 0.95, 1],
        });

        const backdropOpacity = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        });

        return (
          <Modal
            visible={!!previewProduct}
            transparent
            animationType="none"
            onRequestClose={closePreview}
            statusBarTranslucent
          >
            <View style={styles.previewModalContainer}>
              {/* Stationary Ambient Blur Backdrop */}
              <CikkaBlurBackdrop opacityAnim={backdropOpacity} onPress={closePreview} />


              {/* Mode 1: Product Preview Card with Origin-Based Scale and Fly-Back Animation */}
              {modalMode === 'preview' && (
                <Animated.View
                  style={[
                    styles.previewCardOuter,
                    {
                      opacity: cardOpacity,
                      transform: [
                        { translateX: cardTranslateX },
                        { translateY: cardTranslateY },
                        { scale: cardScale },
                      ],
                    },
                  ]}
                  pointerEvents="box-none"
                >
                  <TouchableOpacity
                    style={styles.previewCardTouchable}
                    activeOpacity={0.96}
                    onPress={closePreview}
                  >
                    {/* Main Card */}
                    <View style={styles.previewCard}>
                      {/* Top Product Image Container */}
                      <View style={styles.previewImageWrap}>
                        <Image
                          key={`preview-img-${previewProduct.id}`}
                          source={{
                            uri:
                              previewProduct.image ||
                              (previewProduct as any).imageUrl ||
                              (previewProduct as any).img ||
                              'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
                          }}
                          style={styles.previewImage}
                          resizeMode="cover"
                        />

                        {/* Wishlist Button floating top-right */}
                        <AnimatedHeartButton
                          isFav={wishlist.has(previewProduct.id)}
                          onPress={() => toggleWishlist(previewProduct.id)}
                          size={18}
                          buttonSize={38}
                          style={styles.previewHeartBtn}
                          backgroundColor="rgba(255, 255, 255, 0.92)"
                        />
                      </View>

                      {/* Card Body */}
                      <View style={styles.previewBody}>
                        {/* Brand & Star Rating Row */}
                        <View style={styles.previewBrandRow}>
                          <Text style={styles.previewBrandText}>
                            {previewProduct.brand?.toUpperCase() || 'OFFICIAL STORE'}
                          </Text>
                          <View style={styles.previewRatingWrap}>
                            <Text style={styles.previewStar}>★</Text>
                            <Text style={styles.previewRatingScore}>
                              {previewProduct.rating ? previewProduct.rating.toFixed(1) : '4.9'}
                            </Text>
                          </View>
                        </View>

                        {/* Full Product Title */}
                        <Text style={styles.previewTitle} numberOfLines={2}>
                          {previewProduct.title}
                        </Text>

                        {/* Specs / Subtitle */}
                        <Text style={styles.previewSubtitle} numberOfLines={1}>
                          {previewProduct.specs?.join(' • ') || 'Premium Quality • Official Cikka Mall'}
                        </Text>

                        {/* Price and CI Points Offer Row */}
                        <View style={styles.previewPriceRow}>
                          <View>
                            <Text style={styles.previewPriceLabel}>EXCLUSIVE PRICE</Text>
                            <Text style={styles.previewPriceValue}>
                              ₹{previewProduct.price.toLocaleString('en-IN')}
                            </Text>
                          </View>

                          <View style={styles.previewOfferPill}>
                            <Text style={styles.previewOfferPillText}>
                              +{getCIPointsForPrice(previewProduct.price, 1)} CI Pts
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    {/* Circular Share Button Centered in Middle Below Card */}
                    <View style={styles.previewShareCenterWrap}>
                      <TouchableOpacity
                        style={styles.previewShareCircleBtn}
                        activeOpacity={0.8}
                        onPress={handleOpenShareDirect}
                      >
                        <Svg
                          width={22}
                          height={22}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                          <Polyline points="16 6 12 2 8 6" />
                          <Line x1="12" y1="2" x2="12" y2="15" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* Mode 2: Direct Share Modal (Seamlessly mounted in same blur backdrop) */}
              {modalMode === 'share' && (
                <Animated.View
                  style={[
                    styles.previewCardOuter,
                    {
                      opacity: shareMorphAnim,
                      transform: [
                        {
                          scale: shareMorphAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.92, 1],
                          }),
                        },
                        {
                          translateY: shareMorphAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [16, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                  pointerEvents="box-none"
                >
                  <MallShareModal
                    visible={true}
                    product={previewProduct}
                    onClose={closePreview}
                    isDirectContent={true}
                  />
                </Animated.View>
              )}
            </View>
          </Modal>
        );
      })()}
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
    paddingBottom: 120,
    gap: 16,
  },

  /* ── 1. HEADER (Photo 1) ── */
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
    fontSize: 22,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  headerSubTitle: {
    fontSize: 12.5,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },

  /* ── 2. SEARCH BAR (Photo 1) ── */
  searchBarOuter: {
    width: '100%',
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: '#F1F5F9',
    borderRadius: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.7)',
  },
  searchInput: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
    color: '#09090b',
  },
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── 3. HERO DROP BANNER (Photo 1) ── */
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
    width: SCREEN_W - 32,
    height: 230,
    position: 'relative',
    justifyContent: 'space-between',
    padding: 20,
  },
  bannerShoeImage: {
    position: 'absolute',
    right: -10,
    top: 15,
    width: '58%',
    height: '80%',
    transform: [{ rotate: '-12deg' }],
  },
  bannerBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  bannerBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: '#EF4444',
  },
  bannerContent: {
    gap: 12,
    zIndex: 2,
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 28,
  },
  bannerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerCtaBtn: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  bannerSubText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 11,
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
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  bannerDotActive: {
    width: 16,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },

  /* ── 4. CATEGORIES (Photo 1) ── */
  sectionWrap: {
    width: '100%',
  },
  sectionCategoryHeader: {
    fontSize: 11,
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
    fontSize: 13,
    fontWeight: '800',
    color: '#09090B',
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

  /* ── 5. FEATURED PRIVILEGES & 2-COLUMN GRID (Photo 2) ── */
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
    borderRadius: 26,
    backgroundColor: '#EFF4FA',
    overflow: 'hidden',
  },
  cardImageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfoWrap: {
    backgroundColor: '#EFF4FA',
    paddingHorizontal: 12,
    paddingTop: 10,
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
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
  },
  cardPointsBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 10,
  },
  cardPointsBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9333EA',
  },

  /* ── 7. BRANDS SCROLL ── */
  brandSwipeHeader: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  brandsScrollContent: {
    gap: 10,
    paddingVertical: 4,
  },
  brandPillCard: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    minWidth: 100,
  },
  brandPillName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#09090B',
  },
  brandPillSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },

  /* ── 8. LIVE FEED ── */
  liveFeedBadge: {
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.3)',
  },
  liveFeedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.8,
  },
  scrollLoaderWrap: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  loaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
  },
  loaderSubtle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
  },

  /* ── 9. HOLD / LONG-PRESS POP-UP (Exact Profile Blur Effect & Premium Card) ── */
  previewModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  blurBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        } as any)
      : {}),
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
    fontFamily: 'Inter_800ExtraBold',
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
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090B',
  },
  previewTitle: {
    fontSize: 17,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090B',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewSubtitle: {
    fontSize: 12.5,
    fontFamily: 'Inter_500Medium',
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
    fontFamily: 'Inter_800ExtraBold',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  previewPriceValue: {
    fontSize: 20,
    fontFamily: 'Inter_800ExtraBold',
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
    fontFamily: 'Inter_800ExtraBold',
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
});
