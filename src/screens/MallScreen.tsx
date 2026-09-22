import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, TextInput, Dimensions, Image, Animated,
  Platform, StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Line, Circle, Polyline, Rect } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width: SCREEN_W } = Dimensions.get('window');

/* ── BANNER ADS ── */
const BANNERS = [
  {
    id: 1,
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
  },
  {
    id: 2,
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
  },
  {
    id: 3,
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
  },
  {
    id: 4,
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
  },
  {
    id: 5,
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
  },
];

/* ── CATEGORIES (matches HTML) ── */
const MALL_CATEGORIES = [
  { id: 'cosmetic', label: 'Cosmetic' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'bags', label: 'Bags' },
  { id: 'shoeswear', label: 'Shoeswear' },
];

/* ── FEATURED PRODUCTS ── */
const PRODUCTS = [
  {
    id: 1, name: 'Graphite Trench Coat', brand: 'Noir Luxury',
    price: '₹5,490', originalPrice: '₹7,990', rating: '4.9', points: 549,
    sale: true, category: 'Outerwear',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&q=80',
  },
  {
    id: 2, name: 'Summer Floral Dress', brand: 'Zara Official',
    price: '₹3,990', originalPrice: '₹4,990', rating: '4.8', points: 399,
    sale: false, category: 'Dresses',
    image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
  },
  {
    id: 3, name: 'Light Sky Ribbed Knit', brand: 'Uniqlo Select',
    price: '₹2,990', originalPrice: '₹3,990', rating: '4.7', points: 299,
    sale: true, category: 'Knitwear',
    image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&q=80',
  },
  {
    id: 4, name: 'Sneakers Pro', brand: 'Nike India',
    price: '₹8,995', originalPrice: '₹10,995', rating: '4.9', points: 899,
    sale: true, category: 'Sneakers',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
];

/* ── BRANDS ── */
const BRANDS = [
  { name: 'Apple', subtitle: 'Official Store', text: null },
  { name: 'Nike', subtitle: 'Sportswear', text: 'Nike' },
  { name: 'Sony', subtitle: 'Audio & Tech', text: 'SONY' },
  { name: 'Zara', subtitle: 'Runway Fashion', text: 'ZARA' },
  { name: 'Samsung', subtitle: 'Mobiles & Displays', text: 'SAMSUNG' },
  { name: "Levi's", subtitle: 'Denim & Apparel', text: "LEVI'S" },
  { name: 'H&M', subtitle: 'Urban Essentials', text: 'H&M' },
];

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const PLACEHOLDER_WORDS = ['brands', 'products', 'styles', 'trends', 'categories'];

export default function MallScreen({ onNavigate, onBack }: MallScreenProps) {
  const [search, setSearch] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [activeBanner, setActiveBanner] = useState(0);

  const bannerRef = useRef<ScrollView>(null);
  const bannerTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Animated word ticker
  const tickerIndex = useRef(0);
  const tickerCurrentY = useRef(new Animated.Value(0)).current;
  const tickerNextY = useRef(new Animated.Value(1)).current; // 1 = translateY(full height below)
  const [currentWord, setCurrentWord] = useState(PLACEHOLDER_WORDS[0]);
  const [nextWord, setNextWord] = useState(PLACEHOLDER_WORDS[1]);

  // Fade for placeholder
  const placeholderOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(placeholderOpacity, {
      toValue: !search && !isFocused ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [search, isFocused]);

  // Word ticker animation
  useEffect(() => {
    const interval = setInterval(() => {
      const nextIdx = (tickerIndex.current + 1) % PLACEHOLDER_WORDS.length;
      const nextNextIdx = (nextIdx + 1) % PLACEHOLDER_WORDS.length;

      setNextWord(PLACEHOLDER_WORDS[nextIdx]);
      tickerNextY.setValue(20);
      Animated.parallel([
        Animated.timing(tickerCurrentY, { toValue: -20, duration: 300, useNativeDriver: true }),
        Animated.timing(tickerNextY, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => {
        tickerIndex.current = nextIdx;
        setCurrentWord(PLACEHOLDER_WORDS[nextIdx]);
        setNextWord(PLACEHOLDER_WORDS[nextNextIdx]);
        tickerCurrentY.setValue(0);
        tickerNextY.setValue(20);
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Banner auto-scroll
  useEffect(() => {
    bannerTimer.current = setInterval(() => {
      setActiveBanner(prev => {
        const next = (prev + 1) % BANNERS.length;
        bannerRef.current?.scrollTo({ x: next * (SCREEN_W - 40), animated: true });
        return next;
      });
    }, 4000);
    return () => { if (bannerTimer.current) clearInterval(bannerTimer.current); };
  }, []);

  const toggleFavorite = (id: number) => {
    setFavorites(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleProductPress = (prod: typeof PRODUCTS[0]) => {
    onNavigate?.('mall-product', { product: JSON.stringify(prod) });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── TOP DARK STAGE ── */}
      <View style={styles.darkStage}>
        {/* Status bar clearance */}
        <View style={styles.statusBarSpace} />

        {/* Header row */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            {onBack && (
              <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.75}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="15 18 9 12 15 6" />
                </Svg>
              </TouchableOpacity>
            )}
            <View>
              <Text style={styles.headerTitle}>Cikka Mall</Text>
              <Text style={styles.headerSub}>Credit Card Exclusive</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('favorites')} activeOpacity={0.75}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </Svg>
              {favorites.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{favorites.length}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('cart')} activeOpacity={0.75}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <Line x1="3" y1="6" x2="21" y2="6" />
                <Path d="M16 10a4 4 0 0 1-8 0" />
              </Svg>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ── WHITE CONTENT AREA ── */}
      <View style={styles.whiteSheet}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Search Bar */}
          <View style={styles.searchWrap}>
            <View style={[styles.searchBar, isFocused && styles.searchBarFocused]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                <Circle cx={11} cy={11} r={8} />
                <Line x1="21" y1="21" x2="16.65" y2="16.65" />
              </Svg>

              {/* Animated placeholder overlay */}
              {!search && !isFocused && (
                <Animated.View style={[styles.placeholderOverlay, { opacity: placeholderOpacity }]} pointerEvents="none">
                  <Text style={styles.placeholderStatic}>Search by </Text>
                  <View style={styles.placeholderTicker}>
                    <Animated.Text style={[styles.placeholderWord, { transform: [{ translateY: tickerCurrentY }] }]}>
                      {currentWord}
                    </Animated.Text>
                    <Animated.Text style={[styles.placeholderWord, styles.placeholderWordAbsolute, { transform: [{ translateY: tickerNextY }] }]}>
                      {nextWord}
                    </Animated.Text>
                  </View>
                  <Text style={styles.placeholderStatic}>.....</Text>
                </Animated.View>
              )}

              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                returnKeyType="search"
              />

              <TouchableOpacity style={styles.filterBtn} onPress={() => onNavigate?.('mall-category', { category: 'all' })} activeOpacity={0.75}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.2}>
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

          {/* ── BANNER CAROUSEL ── */}
          <View style={styles.bannerSection}>
            <ScrollView
              ref={bannerRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onMomentumScrollEnd={(e) => {
                const page = Math.round(e.nativeEvent.contentOffset.x / (SCREEN_W - 40));
                setActiveBanner(page);
              }}
              style={styles.bannerScroll}
            >
              {BANNERS.map((banner) => (
                <TouchableOpacity
                  key={banner.id}
                  style={styles.bannerCard}
                  activeOpacity={0.92}
                  onPress={() => onNavigate?.('mall-category', { category: banner.id })}
                >
                  <Image source={{ uri: banner.image }} style={styles.bannerImage} />
                  {/* Gradient overlay */}
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.92)']}
                    style={styles.bannerOverlay}
                    start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                  />
                  {/* Label badge */}
                  <View style={[styles.bannerBadge, { backgroundColor: banner.labelBg, borderColor: banner.labelBorder }]}>
                    <Text style={[styles.bannerBadgeText, { color: banner.labelColor }]}>{banner.label}</Text>
                  </View>
                  {/* Text */}
                  <View style={styles.bannerContent}>
                    <Text style={styles.bannerTitle}>
                      {banner.title}{'\n'}
                      <Text style={{ color: banner.accentColor }}>{banner.titleAccent}</Text>
                    </Text>
                    <View style={styles.bannerCTARow}>
                      <TouchableOpacity
                        style={[styles.bannerCTA, { backgroundColor: banner.ctaBg }]}
                        activeOpacity={0.85}
                        onPress={() => onNavigate?.('mall-category', { category: banner.id })}
                      >
                        <Text style={[styles.bannerCTAText, { color: banner.ctaText }]}>{banner.cta}</Text>
                      </TouchableOpacity>
                      <Text style={styles.bannerSub}>{banner.sub}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {/* Pagination dots */}
            <View style={styles.bannerDots}>
              {BANNERS.map((_, i) => (
                <View
                  key={i}
                  style={[styles.bannerDot, i === activeBanner && styles.bannerDotActive]}
                />
              ))}
            </View>
          </View>

          {/* ── CATEGORIES ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Categories</Text>
            <View style={styles.categoriesGrid}>
              {MALL_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.categoryItem}
                  onPress={() => onNavigate?.('mall-category', { category: cat.label })}
                  activeOpacity={0.85}
                >
                  <View style={styles.categoryIconWrap}>
                    <CikkaIcon
                      name={cat.id === 'cosmetic' ? 'Sparkles' : cat.id === 'fashion' ? 'Shirt' : cat.id === 'bags' ? 'ShoppingBag' : 'Footprints'}
                      color="#1e293b"
                      size={26}
                    />
                  </View>
                  <Text style={styles.categoryLabel}>{cat.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── FEATURED PRODUCTS ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Featured Privileges</Text>
              <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'all' })} activeOpacity={0.75}>
                <Text style={styles.viewAllText}>View All →</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.productGrid}>
              {PRODUCTS.map((prod) => (
                <TouchableOpacity
                  key={prod.id}
                  style={styles.productCard}
                  onPress={() => handleProductPress(prod)}
                  activeOpacity={0.88}
                >
                  <View style={styles.productImageWrap}>
                    <Image source={{ uri: prod.image }} style={styles.productImage} resizeMode="cover" />
                    {prod.sale && (
                      <View style={styles.saleBadge}>
                        <Text style={styles.saleBadgeText}>SALE</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.heartBtn}
                      onPress={() => toggleFavorite(prod.id)}
                      activeOpacity={0.8}
                    >
                      <CikkaIcon
                        name="Heart"
                        color={favorites.includes(prod.id) ? '#f43f5e' : 'rgba(255,255,255,0.8)'}
                        size={14}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productBrand}>{prod.brand}</Text>
                    <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.productPrice}>{prod.price}</Text>
                      <View style={styles.pointsBadge}>
                        <Text style={styles.pointsBadgeText}>+{prod.points}pts</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── FASHION EDIT PROMO ── */}
          <TouchableOpacity
            style={styles.promoBanner}
            onPress={() => onNavigate?.('mall-category', { category: 'Fashion' })}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={['#4c1d95', '#3730a3', '#0f172a']}
              start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
              style={styles.promoBannerGradient}
            >
              <View style={styles.promoLeft}>
                <Text style={styles.promoTag}>Fashion Edit</Text>
                <Text style={styles.promoTitle}>Elevate Your Wardrobe</Text>
                <Text style={styles.promoSub}>Extra 10% Off with HDFC Regalia</Text>
              </View>
              <View style={styles.promoBtn}>
                <Text style={styles.promoBtnText}>Explore →</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* ── SEARCH BY BRANDS ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.brandsSectionLabel}>Search by Brands</Text>
              <Text style={styles.brandsSwipe}>Swipe →</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.brandsScroll}
            >
              {BRANDS.map((brand) => (
                <TouchableOpacity
                  key={brand.name}
                  style={styles.brandCard}
                  onPress={() => onNavigate?.('mall-category', { category: brand.name })}
                  activeOpacity={0.85}
                >
                  <Text style={styles.brandCardName}>{brand.name}</Text>
                  <View style={styles.brandCardRight}>
                    <Text style={styles.brandCardTitle}>{brand.name}</Text>
                    <Text style={styles.brandCardSub}>{brand.subtitle}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
  },

  /* ── DARK STAGE ── */
  darkStage: {
    backgroundColor: '#09090b',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  statusBarSpace: {
    height: Platform.OS === 'ios' ? 48 : 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row', gap: 8,
  },
  iconBtn: {
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4, right: -4,
    minWidth: 18, height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff', fontSize: 9.5, fontWeight: '800',
  },

  /* ── WHITE SHEET ── */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 16,
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
  },

  /* ── SEARCH BAR ── */
  searchWrap: {
    marginBottom: 16,
  },
  searchBar: {
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(226,232,240,0.8)',
    borderWidth: 1,
    borderColor: 'rgba(203,213,225,0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchBarFocused: {
    borderColor: '#7c3aed',
    backgroundColor: '#ffffff',
  },
  placeholderOverlay: {
    position: 'absolute',
    left: 38,
    right: 38,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  placeholderStatic: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
  },
  placeholderTicker: {
    height: 22,
    overflow: 'hidden',
    position: 'relative',
    minWidth: 60,
  },
  placeholderWord: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
    height: 22,
    lineHeight: 22,
  },
  placeholderWordAbsolute: {
    position: 'absolute',
    top: 0, left: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#09090b',
    fontWeight: '500',
    height: '100%',
  },
  filterBtn: {
    width: 28, height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(203,213,225,0.6)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* ── BANNER ── */
  bannerSection: {
    marginBottom: 18,
    position: 'relative',
  },
  bannerScroll: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  bannerCard: {
    width: SCREEN_W - 40,
    height: 220,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: '100%',
  },
  bannerBadge: {
    position: 'absolute',
    top: 14, left: 18,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  bannerBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  bannerContent: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    padding: 18,
    gap: 8,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    lineHeight: 26,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  bannerCTARow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerCTA: {
    height: 32,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  bannerCTAText: {
    fontSize: 11,
    fontWeight: '800',
  },
  bannerSub: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '500',
  },
  bannerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  bannerDot: {
    width: 8, height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(203,213,225,0.6)',
  },
  bannerDotActive: {
    width: 10, height: 10,
    backgroundColor: '#334155',
  },

  /* ── CATEGORIES ── */
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  categoriesGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  categoryItem: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(226,232,240,0.6)',
    alignItems: 'center',
    gap: 8,
  },
  categoryIconWrap: {
    width: 44, height: 44,
    alignItems: 'center', justifyContent: 'center',
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    letterSpacing: -0.2,
    textAlign: 'center',
  },

  /* ── FEATURED PRODUCTS ── */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7c3aed',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    width: (SCREEN_W - 40 - 12) / 2,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  productImageWrap: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
    backgroundColor: '#f8fafc',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  saleBadge: {
    position: 'absolute',
    top: 8, left: 8,
    backgroundColor: '#ef4444',
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 6,
  },
  saleBadgeText: {
    color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 0.5,
  },
  heartBtn: {
    position: 'absolute',
    top: 8, right: 8,
    width: 28, height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center', justifyContent: 'center',
  },
  productInfo: {
    padding: 10,
  },
  productBrand: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  productName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  pointsBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 8,
  },
  pointsBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#92400e',
  },

  /* ── PROMO BANNER ── */
  promoBanner: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#4c1d95',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  promoBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  promoLeft: {
    flex: 1,
    gap: 4,
  },
  promoTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#c4b5fd',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  promoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  promoSub: {
    fontSize: 11,
    color: '#cbd5e1',
  },
  promoBtn: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#ffffff',
  },
  promoBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },

  /* ── BRANDS ── */
  brandsSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  brandsSwipe: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  brandsScroll: {
    gap: 10,
    paddingRight: 4,
  },
  brandCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  brandCardName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
  },
  brandCardRight: {
    gap: 1,
  },
  brandCardTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  brandCardSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94a3b8',
  },
});
