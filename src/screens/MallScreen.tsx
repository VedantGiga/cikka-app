import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, TextInput, Dimensions, Image, Animated, Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

/* ── AD CAROUSEL SLIDES ── */
const AD_SLIDES = [
  {
    img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    tag: 'PRESTIGE TIMEPIECES',
    tagColor: '#E2E8F0',
    title: 'Time is the\nRarest Luxury.',
    btnText: 'Discover →',
    btnBg: 'rgba(255,255,255,0.12)',
    btnBorder: 'rgba(255,255,255,0.4)',
  },
  {
    img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    tag: 'AUDIO TECH',
    tagColor: '#A78BFA',
    title: 'Pure Sound.\nZero Limits.',
    btnText: 'Pre-Order →',
    btnBg: '#7C3AED',
    btnBorder: '#7C3AED',
  },
  {
    img: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    tag: 'NOIR COLLECTION 2025',
    tagColor: '#D4A853',
    title: 'Elevate Your\nWardrobe.',
    btnText: 'Explore →',
    btnBg: 'rgba(255,255,255,0.15)',
    btnBorder: 'rgba(255,255,255,0.35)',
  },
  {
    img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    tag: 'LIMITED DROP',
    tagColor: '#3B82F6',
    title: 'The Drop.\nApril 25.',
    btnText: 'Get Notified →',
    btnBg: '#3B82F6',
    btnBorder: '#3B82F6',
  },
  {
    img: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',
    tag: 'BEAUTY BY SCIENCE',
    tagColor: '#F59E0B',
    title: 'Radiance\nRitual.',
    btnText: 'Shop Now →',
    btnBg: 'rgba(255,255,255,0.15)',
    btnBorder: 'rgba(255,255,255,0.35)',
  },
];

/* ── CATEGORIES ── */
const CATEGORIES = [
  { label: 'Cosmetic', icon: 'Sparkles' },
  { label: 'Electronics', icon: 'Smartphone' },
  { label: 'Fashion', icon: 'Shirt' },
  { label: 'Retail', icon: 'ShoppingBag' },
];

/* ── FEATURED PRODUCTS (Matches Cikka HTML Specs Exactly) ── */
const FEATURED_PRODUCTS = [
  {
    id: 1,
    name: 'Summer Floral Dress',
    brand: 'Zara Official',
    price: '₹3,990',
    rating: '4.8',
    image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
    sale: false,
  },
  {
    id: 2,
    name: 'Oversized Hoodie',
    brand: 'H&M Basics',
    price: '₹2,490',
    originalPrice: '₹3,999',
    rating: '4.8',
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80',
    sale: true,
  },
  {
    id: 3,
    name: 'Silk Blouse',
    brand: 'Premium Co.',
    price: '₹7,290',
    rating: '4.7',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
    sale: false,
  },
  {
    id: 4,
    name: 'Classic Denim Jacket',
    brand: "Levi's",
    price: '₹5,490',
    rating: '4.5',
    image: 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
    sale: false,
  },
  {
    id: 5,
    name: 'Linen Co-ord Set',
    brand: 'Fabindia',
    price: '₹4,199',
    rating: '4.6',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    sale: false,
  },
  {
    id: 6,
    name: 'Sneakers Pro',
    brand: 'Nike India',
    price: '₹8,995',
    originalPrice: '₹11,999',
    rating: '4.8',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    sale: true,
  },
];

/* ── BRANDS ── */
const BRANDS = [
  { name: 'Apple', icon: 'Smartphone' },
  { name: 'Nike', icon: 'Footprints' },
  { name: 'Sony', icon: 'Tv' },
  { name: 'Zara', icon: 'Sparkles' },
  { name: 'Samsung', icon: 'Tablet' },
  { name: "Levi's", icon: 'Shirt' },
  { name: 'H&M', icon: 'ShoppingBag' },
  { name: 'Puma', icon: 'Zap' },
];

/* ── TRENDING PRODUCTS ── */
const TRENDING_PRODUCTS = [
  {
    id: 101,
    name: 'AirPods Pro',
    brand: 'Apple',
    price: '₹24,900',
    rating: '4.9',
    image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=800&q=80',
    sale: false,
  },
  {
    id: 102,
    name: 'Classic Denim Jacket',
    brand: "Levi's",
    price: '₹5,490',
    rating: '4.5',
    image: 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
    sale: true,
  },
];

/* ── YOUR INTEREST (Matches User Screenshot) ── */
const INTEREST_PRODUCTS = [
  {
    id: 103,
    name: 'Silk Blouse',
    brand: 'Premium Co.',
    price: '₹7,290',
    rating: '4.7',
    iconName: 'Shirt',
    bgGradient: ['rgba(139,92,246,0.18)', 'rgba(18,17,24,1)'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
  },
  {
    id: 104,
    name: 'Oversized Hoodie',
    brand: 'H&M Basics',
    price: '₹2,490',
    originalPrice: '₹3,999',
    rating: '4.8',
    iconName: 'Shirt',
    bgGradient: ['rgba(239,68,68,0.18)', 'rgba(18,17,24,1)'] as const,
    sale: true,
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80',
  },
  {
    id: 105,
    name: 'Running Shoes',
    brand: 'Nike India',
    price: '₹9,990',
    rating: '4.8',
    iconName: 'Zap',
    bgGradient: ['rgba(20,184,166,0.18)', 'rgba(18,17,24,1)'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
];

/* ── YOU MIGHT LIKE (Matches User Screenshot) ── */
const YOU_MIGHT_LIKE_PRODUCTS = [
  {
    id: 201,
    name: 'Matte Lipstick Set',
    brand: 'Cosmetic',
    price: '₹1,299',
    rating: '4.7',
    iconName: 'Scissors',
    bgGradient: ['rgba(159,18,57,0.25)', 'rgba(18,17,24,1)'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80',
  },
  {
    id: 202,
    name: 'Minimalist Backpack',
    brand: 'Retail',
    price: '₹3,499',
    rating: '4.6',
    iconName: 'Package',
    bgGradient: ['rgba(30,58,138,0.3)', 'rgba(18,17,24,1)'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
  },
];

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const getRewardPoints = (priceStr: string, customPts?: number) => {
  if (customPts) return `+${customPts} Pts`;
  const num = parseInt((priceStr || '').replace(/[^0-9]/g, ''), 10);
  if (isNaN(num) || num === 0) return '+250 Pts';
  const pts = Math.round(num * 0.1);
  return `+${pts} Pts`;
};

export default function MallScreen({ onNavigate }: MallScreenProps) {
  const [search, setSearch] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [adIndex, setAdIndex] = useState(0);
  const adScrollRef = useRef<ScrollView>(null);
  const animatedPlaceholderValue = useRef(new Animated.Value(0)).current;
  const placeholderFadeAnim = useRef(new Animated.Value(1)).current;

  // Smooth fade opacity for placeholder on focus/typing change
  useEffect(() => {
    Animated.timing(placeholderFadeAnim, {
      toValue: !search && !isFocused ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [search, isFocused]);

  // Animated Search Placeholder (10-second infinite loop matching Cikka HTML)
  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(animatedPlaceholderValue, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    animation.start();
    return () => animation.stop();
  }, []);

  const translateYPlaceholder = animatedPlaceholderValue.interpolate({
    inputRange: [
      0, 0.15,
      0.20, 0.35,
      0.40, 0.55,
      0.60, 0.75,
      0.80, 0.95,
      1
    ],
    outputRange: [
      0, 0,
      -20, -20,
      -40, -40,
      -60, -60,
      -80, -80,
      -100
    ],
  });

  // Filter search results
  const query = search.trim().toLowerCase();
  const ALL_PRODUCTS = [...FEATURED_PRODUCTS, ...TRENDING_PRODUCTS, ...INTEREST_PRODUCTS];
  const searchResults = query
    ? ALL_PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          (p.brand && p.brand.toLowerCase().includes(query))
      )
    : [];
  const matchedBrands = query
    ? BRANDS.filter((b) => b.name.toLowerCase().includes(query))
    : [];
  const matchedCategories = query
    ? CATEGORIES.filter((c) => c.label.toLowerCase().includes(query))
    : [];

  // Auto carousel slide timer
  useEffect(() => {
    const timer = setInterval(() => {
      setAdIndex((prev) => {
        const next = (prev + 1) % AD_SLIDES.length;
        adScrollRef.current?.scrollTo({ x: next * width, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        {/* ── STICKY HEADER (Cikka Mall + Search Bar) ── */}
        <View style={styles.stickyHeader}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Cikka Mall</Text>
              <Text style={styles.headerSub}>Credit Card Exclusive</Text>
            </View>
            <View style={styles.headerIcons}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => onNavigate?.('favorites')}
                activeOpacity={0.8}
              >
                <CikkaIcon name="Heart" color="#F43F5E" size={17} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => onNavigate?.('cart')}
                activeOpacity={0.8}
              >
                <CikkaIcon name="ShoppingBag" color="#A78BFA" size={17} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Search bar */}
          <View style={[styles.searchWrap, isFocused && styles.searchWrapFocused]}>
            <CikkaIcon name="Search" color={isFocused ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.3)'} size={15} style={styles.searchIcon} />
            <View style={styles.searchInnerWrap}>
              <Animated.View
                style={[
                  styles.placeholderContainer,
                  { opacity: placeholderFadeAnim },
                ]}
                pointerEvents="none"
              >
                <Text style={styles.placeholderFixedText}>Search for</Text>
                <View style={styles.placeholderWordWrapper}>
                  <Animated.View style={{ transform: [{ translateY: translateYPlaceholder }] }}>
                    {['products...', 'brands...', 'categories...', 'trends...', 'styles...', 'products...'].map((word, idx) => (
                      <Text key={idx} style={styles.placeholderWordText}>
                        {word}
                      </Text>
                    ))}
                  </Animated.View>
                </View>
              </Animated.View>
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
              />
            </View>
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} style={styles.clearSearchBtn} activeOpacity={0.7}>
                <CikkaIcon name="X" color="rgba(255,255,255,0.6)" size={14} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {query.length > 0 ? (
          /* ── REAL-TIME SEARCH RESULTS ── */
          <View style={styles.searchResultsContainer}>
            <View style={styles.searchHeaderRow}>
              <Text style={styles.searchHeaderTitle}>Results for "{search}"</Text>
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
                <Text style={styles.clearSearchText}>Clear All</Text>
              </TouchableOpacity>
            </View>

            {matchedBrands.length > 0 && (
              <View style={styles.searchSectionBlock}>
                <Text style={styles.searchSectionLabel}>BRANDS</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {matchedBrands.map((b, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.searchBrandChip}
                      onPress={() => onNavigate?.('mall-category', { category: b.name })}
                      activeOpacity={0.8}
                    >
                      <CikkaIcon name={b.icon} color="#fff" size={16} />
                      <Text style={styles.searchBrandChipText}>{b.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {matchedCategories.length > 0 && (
              <View style={styles.searchSectionBlock}>
                <Text style={styles.searchSectionLabel}>CATEGORIES</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {matchedCategories.map((cat, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.searchCatChip}
                      onPress={() => onNavigate?.('mall-category', { category: cat.label })}
                      activeOpacity={0.8}
                    >
                      <CikkaIcon name={cat.icon} color="#A78BFA" size={16} />
                      <Text style={styles.searchCatChipText}>{cat.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.searchSectionBlock}>
              <Text style={styles.searchSectionLabel}>PRODUCTS ({searchResults.length})</Text>
              {searchResults.length > 0 ? (
                <View style={styles.productGrid}>
                  {searchResults.map((prod, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.productCard}
                      onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(prod) })}
                      activeOpacity={0.85}
                    >
                      <View style={styles.productHero}>
                        <Image source={{ uri: prod.image }} style={styles.productHeroImg} resizeMode="cover" />
                        <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                          <CikkaIcon name="Heart" color="#fff" size={13} />
                        </TouchableOpacity>
                        {prod.sale && (
                          <View style={styles.saleBadge}>
                            <Text style={styles.saleBadgeText}>SALE</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.productInfo}>
                        <View style={styles.productHeaderRow}>
                          <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                          <View style={styles.pointsBadge}>
                            <Text style={styles.pointsBadgeText}>{getRewardPoints(prod.price, (prod as any).points)}</Text>
                          </View>
                        </View>
                        <Text style={styles.productBrand}>{prod.brand || 'Category'}</Text>
                        <View style={styles.productPriceRow}>
                          <Text style={styles.productPrice}>{prod.price}</Text>
                          {(prod as any).originalPrice ? (
                            <Text style={styles.originalPrice}>{(prod as any).originalPrice}</Text>
                          ) : null}
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={styles.noResultsBox}>
                  <CikkaIcon name="Search" color="rgba(255,255,255,0.2)" size={44} />
                  <Text style={styles.noResultsTitle}>No products found</Text>
                  <Text style={styles.noResultsSub}>Try searching for "Sony", "Zara", "Apple", "Hoodie" or "Watch"</Text>
                </View>
              )}
            </View>
          </View>
        ) : (
          /* ── DEFAULT FEED ── */
          <>
            {/* ── TOP AD CAROUSEL (400px height poster slider) ── */}
        <View style={styles.adCarouselWrap}>
          <ScrollView
            ref={adScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setAdIndex(idx);
            }}
          >
            {AD_SLIDES.map((slide, i) => (
              <View key={i} style={styles.adSlide}>
                <Image source={{ uri: slide.img }} style={styles.adImg} resizeMode="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(9,7,12,0.95)']}
                  style={styles.adOverlay}
                />
                <View style={styles.adContent}>
                  <Text style={[styles.adTag, { color: slide.tagColor }]}>{slide.tag}</Text>
                  <Text style={styles.adTitle}>{slide.title}</Text>
                  <TouchableOpacity
                    style={[styles.adBtn, { backgroundColor: slide.btnBg, borderColor: slide.btnBorder }]}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.adBtnText}>{slide.btnText}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Dots Indicator */}
          <View style={styles.adDots}>
            {AD_SLIDES.map((_, i) => (
              <View
                key={i}
                style={[styles.adDot, i === adIndex ? styles.adDotActive : styles.adDotInactive]}
              />
            ))}
          </View>
        </View>

        <View style={styles.sectionBody}>
          {/* ── CATEGORIES ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Categories</Text>
            <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'All' })}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.categoriesGrid}>
            {CATEGORIES.map((cat, i) => (
              <TouchableOpacity
                key={i}
                style={styles.categoryItem}
                onPress={() => onNavigate?.('mall-category', { category: cat.label })}
                activeOpacity={0.8}
              >
                <View style={styles.categoryIconWrap}>
                  <CikkaIcon name={cat.icon} color="rgba(255,255,255,0.6)" size={22} />
                </View>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── FEATURED PRODUCTS ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Featured</Text>
            <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'Featured' })}>
              <Text style={styles.viewAllText}>Explore All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.productGrid}>
            {FEATURED_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.productCard}
                onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(prod) })}
                activeOpacity={0.85}
              >
                <View style={styles.productHero}>
                  <Image source={{ uri: prod.image }} style={styles.productHeroImg} resizeMode="cover" />
                  <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                    <CikkaIcon name="Heart" color="#fff" size={13} />
                  </TouchableOpacity>
                  {prod.sale && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </View>
                <View style={styles.productInfo}>
                  <View style={styles.productHeaderRow}>
                    <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                    <View style={styles.pointsBadge}>
                      <Text style={styles.pointsBadgeText}>{getRewardPoints(prod.price, (prod as any).points)}</Text>
                    </View>
                  </View>
                  <Text style={styles.productBrand}>{prod.brand}</Text>
                  <View style={styles.productPriceRow}>
                    <Text style={styles.productPrice}>{prod.price}</Text>
                    {prod.originalPrice ? (
                      <Text style={styles.originalPrice}>{prod.originalPrice}</Text>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── BIG HERO POSTER BANNER (EXACT MATCH TO SCREENSHOT) ── */}
        <View style={styles.posterWrapContainer}>
          <View style={styles.posterCard}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80' }}
              style={styles.posterImg}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(5,5,7,0.2)', 'transparent', 'rgba(5,5,7,0.92)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.posterContent}>
              <View style={styles.posterSubtitleRow}>
                <View style={styles.posterLine} />
                <Text style={styles.posterSubtitle}>SUMMER COLLECTION</Text>
              </View>
              <Text style={styles.posterTitle}>Elevate Your{'\n'}Wardrobe.</Text>
              <TouchableOpacity
                style={styles.posterBtn}
                activeOpacity={0.85}
                onPress={() => onNavigate?.('mall-category', { category: 'Fashion' })}
              >
                <Text style={styles.posterBtnText}>Explore Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.sectionBody}>
          {/* ── SEARCH BY BRANDS ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Search by Brands</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brandsRow}
            style={{ marginBottom: 24, marginLeft: -20, paddingLeft: 20 }}
          >
            {BRANDS.map((b, i) => (
              <TouchableOpacity
                key={i}
                style={styles.brandItem}
                onPress={() => onNavigate?.('mall-category', { category: b.name })}
                activeOpacity={0.8}
              >
                <View style={styles.brandCircle}>
                  <CikkaIcon name={b.icon} color="#fff" size={24} />
                </View>
                <Text style={styles.brandName}>{b.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── TRENDING 🔥 ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Trending 🔥</Text>
          </View>

          <View style={styles.productGrid}>
            {TRENDING_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.productCard}
                onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(prod) })}
                activeOpacity={0.85}
              >
                <View style={styles.productHero}>
                  <Image source={{ uri: prod.image }} style={styles.productHeroImg} resizeMode="cover" />
                  <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                    <CikkaIcon name="Heart" color="#fff" size={13} />
                  </TouchableOpacity>
                  {prod.sale && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </View>
                <View style={styles.productInfo}>
                  <View style={styles.productHeaderRow}>
                    <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                    <View style={styles.pointsBadge}>
                      <Text style={styles.pointsBadgeText}>{getRewardPoints(prod.price, (prod as any).points)}</Text>
                    </View>
                  </View>
                  <Text style={styles.productBrand}>{prod.brand}</Text>
                  <View style={styles.productPriceRow}>
                    <Text style={styles.productPrice}>{prod.price}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── ADVERTISEMENT POSTER 2 (EXACT MATCH DESIGN) ── */}
        <View style={styles.posterWrapContainer}>
          <View style={styles.posterCard}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800&q=80' }}
              style={styles.posterImg}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(5,5,7,0.2)', 'transparent', 'rgba(5,5,7,0.92)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.posterContent}>
              <View style={styles.posterSubtitleRow}>
                <View style={[styles.posterLine, { backgroundColor: '#38BDF8' }]} />
                <Text style={[styles.posterSubtitle, { color: '#38BDF8' }]}>NEW AUDIO TECH</Text>
              </View>
              <Text style={styles.posterTitle}>Immerse in{'\n'}Sound.</Text>
              <TouchableOpacity
                style={styles.posterBtn}
                activeOpacity={0.85}
                onPress={() => onNavigate?.('mall-category', { category: 'Electronics' })}
              >
                <Text style={styles.posterBtnText}>Pre-order</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── YOUR INTEREST ── */}
        <View style={styles.sectionBody}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Your Interest</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingRight: 20 }}
            style={{ marginLeft: -20, paddingLeft: 20, marginBottom: 24 }}
          >
            {INTEREST_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.productCard}
                onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(prod) })}
                activeOpacity={0.85}
              >
                <LinearGradient colors={prod.bgGradient} style={styles.productHero}>
                  <CikkaIcon name={prod.iconName} color="rgba(255,255,255,0.2)" size={52} />
                  <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                    <CikkaIcon name="Heart" color="#fff" size={13} />
                  </TouchableOpacity>
                  {prod.sale && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </LinearGradient>
                <View style={styles.productInfo}>
                  <View style={styles.productHeaderRow}>
                    <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                    <View style={styles.pointsBadge}>
                      <Text style={styles.pointsBadgeText}>{getRewardPoints(prod.price, (prod as any).points)}</Text>
                    </View>
                  </View>
                  <Text style={styles.productBrand}>{prod.brand || 'Fashion'}</Text>
                  <View style={styles.productPriceRow}>
                    <Text style={styles.productPrice}>{prod.price}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── YOU MIGHT LIKE (Exact Screenshot Styling) ── */}
        <View style={styles.sectionBody}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>You Might Like</Text>
          </View>

          <View style={styles.productGrid}>
            {YOU_MIGHT_LIKE_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.productCard}
                onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(prod) })}
                activeOpacity={0.85}
              >
                <LinearGradient colors={prod.bgGradient} style={styles.productHero}>
                  <CikkaIcon name={prod.iconName} color="rgba(255,255,255,0.2)" size={52} />
                  <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                    <CikkaIcon name="Heart" color="#fff" size={13} />
                  </TouchableOpacity>
                  {prod.sale && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </LinearGradient>
                <View style={styles.productInfo}>
                  <View style={styles.productHeaderRow}>
                    <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                    <View style={styles.pointsBadge}>
                      <Text style={styles.pointsBadgeText}>{getRewardPoints(prod.price, (prod as any).points)}</Text>
                    </View>
                  </View>
                  <Text style={styles.productBrand}>{prod.brand}</Text>
                  <View style={styles.productPriceRow}>
                    <Text style={styles.productPrice}>{prod.price}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </>
    )}
  </ScrollView>
</View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070c' },
  scroll: { flex: 1, backgroundColor: '#09070c' },
  scrollContent: { paddingBottom: 88 },

  /* Sticky Header */
  stickyHeader: {
    backgroundColor: '#09070c',
    paddingHorizontal: 20, paddingTop: 48, paddingBottom: 16,
    zIndex: 50,
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.5, marginBottom: 2 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.38)' },
  headerIcons: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12, height: 42, paddingHorizontal: 12,
  },
  searchWrapFocused: {
    borderColor: '#7C3AED',
  },
  searchIcon: { marginRight: 10 },
  searchInnerWrap: { flex: 1, height: '100%', justifyContent: 'center', position: 'relative' },
  searchInput: { flex: 1, color: '#fff', fontSize: 13, height: '100%' },
  placeholderContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  placeholderFixedText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.4)',
    marginRight: 4,
  },
  placeholderWordWrapper: {
    height: 20,
    overflow: 'hidden',
  },
  placeholderWordText: {
    fontSize: 13,
    height: 20,
    lineHeight: 20,
    color: 'rgba(255, 255, 255, 0.4)',
  },
  clearSearchBtn: {
    padding: 6,
  },

  /* Search Results Styles */
  searchResultsContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  searchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  searchHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
  clearSearchText: {
    fontSize: 12,
    color: '#A78BFA',
    fontWeight: '600',
  },
  searchSectionBlock: {
    marginBottom: 24,
  },
  searchSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  searchBrandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#131118',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  searchBrandChipText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  searchCatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(167, 139, 250, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.25)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  searchCatChipText: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '600',
  },
  noResultsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  noResultsTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
  noResultsSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },

  /* Top Ad Carousel */
  adCarouselWrap: { height: 400, position: 'relative', marginBottom: 20 },
  adSlide: { width, height: 400, position: 'relative' },
  adImg: { width: '100%', height: '100%' },
  adOverlay: { position: 'absolute', inset: 0 },
  adContent: { position: 'absolute', bottom: 28, left: 24, right: 24 },
  adTag: { fontSize: 9, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 8 },
  adTitle: { fontSize: 26, fontWeight: '800', color: '#fff', lineHeight: 30, letterSpacing: -0.5, marginBottom: 14 },
  adBtn: {
    paddingHorizontal: 22, paddingVertical: 10, borderRadius: 30,
    borderWidth: 1, alignSelf: 'flex-start',
  },
  adBtnText: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },

  adDots: { position: 'absolute', bottom: 16, right: 24, flexDirection: 'row', gap: 5 },
  adDot: { height: 3, borderRadius: 2 },
  adDotActive: { width: 16, backgroundColor: '#fff' },
  adDotInactive: { width: 5, backgroundColor: 'rgba(255,255,255,0.3)' },

  /* Sections */
  sectionBody: { paddingHorizontal: 20 },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 12, marginTop: 4,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
  viewAllText: { fontSize: 11, fontWeight: '600', color: '#A78BFA' },

  /* Categories */
  categoriesGrid: {
    flexDirection: 'row', gap: 10, marginBottom: 24,
  },
  categoryItem: { flex: 1, alignItems: 'center', gap: 6 },
  categoryIconWrap: {
    width: '100%', aspectRatio: 1, borderRadius: 14,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
  },
  categoryLabel: { fontSize: 10, color: 'rgba(255,255,255,0.45)', fontWeight: '500' },

  /* Product Cards Grid */
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  productCard: {
    width: (width - 50) / 2,
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden',
  },
  productHero: {
    height: 190, width: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
  },
  productHeroImg: {
    width: '100%', height: '100%',
  },
  originalPrice: {
    fontSize: 10, textDecorationLine: 'line-through', color: 'rgba(255,255,255,0.4)', fontWeight: '500',
  },
  wishlistBtn: {
    position: 'absolute', top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  saleBadge: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: '#EF4444', borderRadius: 5,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  saleBadgeSmall: {
    position: 'absolute', top: 6, left: 6,
    backgroundColor: '#EF4444', borderRadius: 4,
    paddingHorizontal: 4, paddingVertical: 2,
  },
  saleBadgeText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  productInfo: { padding: 12 },
  productHeaderRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2, gap: 6,
  },
  productName: { flex: 1, fontSize: 12, fontWeight: '700', color: '#fff', lineHeight: 16 },
  pointsBadge: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.3)',
    borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1,
  },
  pointsBadgeText: { color: '#A78BFA', fontSize: 10, fontWeight: '800' },
  productBrand: { fontSize: 10, color: 'rgba(255,255,255,0.35)', marginBottom: 6 },
  productPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 13, fontWeight: '800', color: '#fff' },

  /* Posters */
  posterWrapContainer: {
    paddingHorizontal: 20,
    marginBottom: 28,
  },
  posterCard: {
    width: '100%',
    height: 480,
    borderRadius: 32,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#131118',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  posterImg: {
    width: '100%',
    height: '100%',
  },
  posterContent: {
    position: 'absolute',
    bottom: 32,
    left: 24,
    right: 24,
    alignItems: 'flex-start',
  },
  posterSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  posterLine: {
    width: 28,
    height: 2,
    backgroundColor: '#A78BFA',
    borderRadius: 1,
  },
  posterSubtitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#A78BFA',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  posterTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#ffffff',
    lineHeight: 48,
    letterSpacing: -1.5,
    marginBottom: 20,
  },
  posterBtn: {
    backgroundColor: 'rgba(45, 45, 55, 0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 32,
    paddingHorizontal: 30,
    paddingVertical: 14,
  },
  posterBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },

  /* Brands Row */
  brandsRow: { gap: 12, paddingRight: 20 },
  brandItem: { alignItems: 'center' },
  brandCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  brandName: { fontSize: 10, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },

  /* Interest Row */
  interestRow: { gap: 10, paddingRight: 20, paddingBottom: 10 },
  interestCard: {
    width: (width - 50) / 2, borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  interestHero: {
    height: 190, width: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
  },
});
